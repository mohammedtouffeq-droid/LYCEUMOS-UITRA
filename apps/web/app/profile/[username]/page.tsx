'use client';

import React, { use } from 'react';
import InstagramProfileView from '../../../components/multiplayer/InstagramProfileView';

export default function PublicScholarHandleProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const resolved = use(params);
  return <InstagramProfileView targetUsername={decodeURIComponent(resolved.username || '')} />;
}
