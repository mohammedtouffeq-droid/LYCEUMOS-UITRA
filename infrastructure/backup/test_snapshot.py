"""Offline tests. No external calls or credentials."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, mock
import json

import snapshot

SOURCE = 'postgresql://example:dummy@dpg-example-a.oregon-postgres.render.com/example'


class BackupTests(TestCase):
    def test_requires_verified_destination(self):
        self.assertRaises(ValueError, snapshot.private_directory, snapshot.ROOT)
        self.assertRaises(ValueError, snapshot.connection, SOURCE.replace('oregon-postgres.render.com','localhost'))
        self.assertRaises(ValueError, snapshot.connection, SOURCE.replace(':dummy',''))
        cfg = snapshot.connection(SOURCE+'?sslmode=disable')
        self.assertEqual(cfg['sslmode'], 'verify-full')
        self.assertEqual(cfg['sslrootcert'], 'system')

    def simulate(self, directory, fail=False):
        def runner(binary,args,env):
            self.assertNotIn('dummy', ' '.join(args))
            if '--version' in args:
                return b'(PostgreSQL) 18.7'
            if '--list' in args:
                if fail:
                    return b'empty archive'
                return b'123 TABLE DATA public users'
            if binary.name.startswith('pg_dump'):
                self.assertIn('--snapshot=example-snapshot', args)
                self.assertEqual(env['PGPASSWORD'], 'dummy')
                self.assertEqual(env['PGDATABASE'], 'example')
            else:
                self.assertNotIn('PGPASSWORD', env)
            file = next(x[7:] for x in args if x.startswith('--file='))
            Path(file).write_bytes(b'synthetic export')
            return b''
        with mock.patch.object(snapshot,'run',side_effect=runner), mock.patch.object(snapshot.psycopg,'connect') as connect:
            conn = connect.return_value.__enter__.return_value
            conn.info.server_version = 180007
            conn.execute.return_value.fetchall.return_value = [('public', name) for name in
                ('users','video_lectures','video_channels','alembic_version')]
            conn.execute.return_value.fetchone.side_effect = [('example-snapshot',),(0,),(36,),(133,),(1,)]
            snapshot.export(SOURCE, Path(directory), directory)
            self.assertIn('READ ONLY', conn.execute.call_args_list[0].args[0])

    def test_checksums_and_counts(self):
        with TemporaryDirectory() as path:
            self.simulate(path)
            folder = next(Path(path).iterdir())
            self.assertTrue((folder/'EXPORT_COMPLETE').exists())
            self.assertEqual(json.loads(next(folder.glob('*.json')).read_text())['video_channels'],133)
            self.assertEqual(len(list(folder.glob('*.sha256'))),3)
            for sidecar in folder.glob('*.sha256'):
                self.assertEqual(sidecar.read_text().split()[0],snapshot.digest(sidecar.with_suffix('')))

    def test_bad_archive_never_marked_complete(self):
        with TemporaryDirectory() as path:
            self.assertRaises(ValueError,self.simulate,path,True)
            self.assertFalse(list(Path(path).rglob('EXPORT_COMPLETE')))
