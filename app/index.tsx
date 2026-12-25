import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingView } from '@/components/ui';

export default function IndexScreen() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingView message="A iniciar DIGITAL TOOLS..." />;
  }

  return <Redirect href={user ? '/(tabs)' : '/login'} />;
}
