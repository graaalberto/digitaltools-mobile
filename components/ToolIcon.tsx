import React from 'react';
import { Clock, Factory, FileText, Wallet, Wrench } from 'lucide-react-native';

interface ToolIconProps {
  name: string;
  size?: number;
  color?: string;
}

export function ToolIcon({ name, size = 22, color = '#2563EB' }: ToolIconProps) {
  switch (name) {
    case 'factory':
      return <Factory size={size} color={color} />;
    case 'clock':
      return <Clock size={size} color={color} />;
    case 'wallet':
      return <Wallet size={size} color={color} />;
    case 'file-text':
      return <FileText size={size} color={color} />;
    default:
      return <Wrench size={size} color={color} />;
  }
}
