import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ConfigProvider, theme as antdTheme } from 'antd';

type ThemeMode = 'midnight' | 'nebula';

type ThemeContextValue = {
  mode: ThemeMode;
  toggleMode: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'expense-manager-theme';

const palette = {
  midnight: {
    colorPrimary: '#60a5fa',
    colorInfo: '#60a5fa',
    colorSuccess: '#34d399',
    colorWarning: '#fbbf24',
    colorError: '#fb7185',
    colorBgBase: '#0f172a',
    colorBgContainer: 'rgba(15, 23, 42, 0.68)',
    colorBorder: 'rgba(148, 163, 184, 0.18)',
    colorTextBase: '#f8fafc',
    colorTextSecondary: '#cbd5e1',
  },
  nebula: {
    colorPrimary: '#8b5cf6',
    colorInfo: '#818cf8',
    colorSuccess: '#22c55e',
    colorWarning: '#f59e0b',
    colorError: '#f43f5e',
    colorBgBase: '#111827',
    colorBgContainer: 'rgba(17, 24, 39, 0.68)',
    colorBorder: 'rgba(125, 211, 252, 0.16)',
    colorTextBase: '#f8fafc',
    colorTextSecondary: '#dbeafe',
  },
};

export const ThemeProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    return stored || 'midnight';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    localStorage.setItem(STORAGE_KEY, mode);
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      toggleMode: () => setMode((current) => (current === 'midnight' ? 'nebula' : 'midnight')),
    }),
    [mode],
  );

  const token = palette[mode];

  return (
    <ThemeContext.Provider value={value}>
      <ConfigProvider
        theme={{
          algorithm: antdTheme.darkAlgorithm,
          token: {
            ...token,
            borderRadius: 18,
            wireframe: false,
          },
          components: {
            Layout: {
              bodyBg: 'transparent',
              siderBg: 'transparent',
              headerBg: 'transparent',
            },
            Card: {
              colorBgContainer: token.colorBgContainer,
            },
            Table: {
              headerBg: 'rgba(15, 23, 42, 0.72)',
              colorBgContainer: 'rgba(15, 23, 42, 0.42)',
              borderColor: token.colorBorder,
              rowHoverBg: 'rgba(148, 163, 184, 0.08)',
            },
            Menu: {
              darkItemBg: 'transparent',
              darkSubMenuItemBg: 'transparent',
              darkItemSelectedBg: 'rgba(96, 165, 250, 0.18)',
              darkItemHoverBg: 'rgba(148, 163, 184, 0.12)',
            },
            Button: {
              primaryShadow: '0 18px 40px rgba(59, 130, 246, 0.35)',
              defaultBg: 'rgba(148, 163, 184, 0.12)',
            },
            Input: {
              colorBgContainer: 'rgba(15, 23, 42, 0.48)',
              colorBorder: token.colorBorder,
            },
            Select: {
              colorBgContainer: 'rgba(15, 23, 42, 0.48)',
              colorBorder: token.colorBorder,
            },
            DatePicker: {
              colorBgContainer: 'rgba(15, 23, 42, 0.48)',
              colorBorder: token.colorBorder,
            },
            Modal: {
              contentBg: 'rgba(15, 23, 42, 0.92)',
              headerBg: 'transparent',
            },
          },
        }}
      >
        {children}
      </ConfigProvider>
    </ThemeContext.Provider>
  );
};

export const useThemeMode = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useThemeMode must be used within ThemeProvider');
  }

  return context;
};
