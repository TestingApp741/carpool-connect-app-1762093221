import { Platform, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Scalable units based on screen dimensions for responsive design
const guidelineBaseWidth = 375;
const guidelineBaseHeight = 667;

const scale = (size: number) => (SCREEN_WIDTH / guidelineBaseWidth) * size;
const verticalScale = (size: number) => (SCREEN_HEIGHT / guidelineBaseHeight) * size;
const moderateScale = (size: number, factor = 0.5) => size + (scale(size) - size) * factor;

// Color palette with accessibility and contrast considerations
export const Colors = {
  primary: '#007AFF', // iOS blue
  primaryDark: '#0051A8',
  secondary: '#34C759', // iOS green
  secondaryDark: '#228B22',
  backgroundLight: '#FFFFFF',
  backgroundDark: '#121212',
  surfaceLight: '#F2F2F7',
  surfaceDark: '#1E1E1E',
  textPrimaryLight: '#000000',
  textPrimaryDark: '#FFFFFF',
  textSecondaryLight: '#3C3C4399', // 60% opacity black
  textSecondaryDark: '#EBEBF599', // 60% opacity white
  error: '#FF3B30',
  warning: '#FF9500',
  success: '#34C759',
  disabled: '#C7C7CC',
  borderLight: '#C6C6C8',
  borderDark: '#3A3A3C',
};

// Typography scale and font families with accessibility in mind
export const Typography = {
  fontFamilyRegular: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
  fontFamilyMedium: Platform.select({
    ios: 'System',
    android: 'Roboto-Medium',
    default: 'System',
  }),
  fontFamilyBold: Platform.select({
    ios: 'System',
    android: 'Roboto-Bold',
    default: 'System',
  }),

  fontSizeSmall: moderateScale(12),
  fontSizeRegular: moderateScale(14),
  fontSizeMedium: moderateScale(16),
  fontSizeLarge: moderateScale(20),
  fontSizeXLarge: moderateScale(24),
  fontSizeXXLarge: moderateScale(32),

  lineHeightSmall: verticalScale(16),
  lineHeightRegular: verticalScale(20),
  lineHeightMedium: verticalScale(24),
  lineHeightLarge: verticalScale(28),
  lineHeightXLarge: verticalScale(32),
};

// Spacing scale for margin and padding
export const Spacing = {
  xs: moderateScale(4),
  sm: moderateScale(8),
  md: moderateScale(16),
  lg: moderateScale(24),
  xl: moderateScale(32),
  xxl: moderateScale(48),
};

// Border radius tokens for consistent rounding
export const BorderRadius = {
  none: 0,
  small: moderateScale(4),
  medium: moderateScale(8),
  large: moderateScale(16),
  pill: 50,
};

// Shadow styles for elevation on iOS and Android
export const Shadows = {
  light: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 1,
    },
    android: {
      elevation: 1,
    },
    default: {},
  }),
  medium: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 3,
    },
    android: {
      elevation: 3,
    },
    default: {},
  }),
  heavy: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 6,
    },
    android: {
      elevation: 6,
    },
    default: {},
  }),
};

// Common reusable style objects for layout and alignment
export const Layout = {
  flexRow: {
    flexDirection: 'row' as const,
  },
  flexColumn: {
    flexDirection: 'column' as const,
  },
  center: {
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  spaceBetween: {
    justifyContent: 'space-between' as const,
  },
  spaceAround: {
    justifyContent: 'space-around' as const,
  },
  fullWidth: {
    width: '100%' as const,
  },
  fullHeight: {
    height: '100%' as const,
  },
};

// Theme definitions supporting light and dark modes
export const LightTheme = {
  colors: {
    background: Colors.backgroundLight,
    surface: Colors.surfaceLight,
    primary: Colors.primary,
    primaryDark: Colors.primaryDark,
    secondary: Colors.secondary,
    secondaryDark: Colors.secondaryDark,
    textPrimary: Colors.textPrimaryLight,
    textSecondary: Colors.textSecondaryLight,
    error: Colors.error,
    warning: Colors.warning,
    success: Colors.success,
    disabled: Colors.disabled,
    border: Colors.borderLight,
  },
  typography: Typography,
  spacing: Spacing,
  borderRadius: BorderRadius,
  shadows: Shadows,
  layout: Layout,
};

export const DarkTheme = {
  colors: {
    background: Colors.backgroundDark,
    surface: Colors.surfaceDark,
    primary: Colors.primary,
    primaryDark: Colors.primaryDark,
    secondary: Colors.secondary,
    secondaryDark: Colors.secondaryDark,
    textPrimary: Colors.textPrimaryDark,
    textSecondary: Colors.textSecondaryDark,
    error: Colors.error,
    warning: Colors.warning,
    success: Colors.success,
    disabled: Colors.disabled,
    border: Colors.borderDark,
  },
  typography: Typography,
  spacing: Spacing,
  borderRadius: BorderRadius,
  shadows: Shadows,
  layout: Layout,
};

// Export utility functions for scaling
export const Scales = {
  scale,
  verticalScale,
  moderateScale,
};