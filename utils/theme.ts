export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppTheme {
  isDark: boolean;
  colors: {
    primary: string;
    primaryDark: string;
    primarySoft: string;
    success: string;
    successSoft: string;
    warning: string;
    warningSoft: string;
    error: string;
    errorSoft: string;
    background: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    tabBar: string;
    inputBg: string;
    overlay: string;
    white: string;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
}

export const LIGHT_THEME: AppTheme = {
  isDark: false,
  colors: {
    primary: '#2563EB',
    primaryDark: '#1E40AF',
    primarySoft: '#EFF6FF',
    success: '#16A34A',
    successSoft: '#ECFDF5',
    warning: '#D97706',
    warningSoft: '#FFFBEB',
    error: '#DC2626',
    errorSoft: '#FEF2F2',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceElevated: '#F1F5F9',
    border: '#E2E8F0',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    tabBar: '#FFFFFF',
    inputBg: '#FFFFFF',
    overlay: 'rgba(15, 23, 42, 0.45)',
    white: '#FFFFFF',
  },
  radius: { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
};

export const DARK_THEME: AppTheme = {
  isDark: true,
  colors: {
    primary: '#3B82F6',
    primaryDark: '#2563EB',
    primarySoft: 'rgba(37, 99, 235, 0.18)',
    success: '#22C55E',
    successSoft: 'rgba(22, 163, 74, 0.18)',
    warning: '#F59E0B',
    warningSoft: 'rgba(217, 119, 6, 0.18)',
    error: '#EF4444',
    errorSoft: 'rgba(220, 38, 38, 0.18)',
    background: '#0F172A',
    surface: '#1E293B',
    surfaceElevated: '#273549',
    border: '#334155',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    tabBar: '#0F172A',
    inputBg: '#0F172A',
    overlay: 'rgba(2, 6, 23, 0.7)',
    white: '#FFFFFF',
  },
  radius: { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
};
