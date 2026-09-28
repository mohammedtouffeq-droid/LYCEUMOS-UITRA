
## Space asset build
The celestial scene system uses local WebP assets. The repository does not require those binaries to be manually supplied: `npm run prepare-space-assets` fetches the declared NASA source URLs, converts them to the manifest dimensions, writes the local WebP files, and updates the manifest file-size/SHA-256 metadata. `npm run verify` runs this preparation before the normal web verification/build sequence.
