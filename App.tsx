import React, { useEffect, useReducer, createContext, useContext, ReactNode } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar, View, ActivityIndicator, Platform } from 'react-native';
import { ThemeProvider } from 'styled-components/native';
import { theme, GlobalStyles } from './styles';
import { apiClient, AuthToken, User, authenticate, refreshToken, logout } from './api';

// Screens (placeholders for actual implementations)
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import RideDetailsScreen from './screens/RideDetailsScreen';
import CreateRideScreen from './screens/CreateRideScreen';
import ProfileScreen from './screens/ProfileScreen';
import ChatScreen from './screens/ChatScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';

// Types for navigation params (simplified)
type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Home: undefined;
  RideDetails: { rideId: string };
  CreateRide: undefined;
  Profile: undefined;
  Chat: { chatId: string };
  AdminDashboard: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

// Auth state and actions
type AuthState = {
  isLoading: boolean;
  isSignout: boolean;
  userToken: AuthToken | null;
  user: User | null;
  isAdmin: boolean;
};

type AuthAction =
  | { type: 'RESTORE_TOKEN'; token: AuthToken | null; user: User | null }
  | { type: 'SIGN_IN'; token: AuthToken; user: User }
  | { type: 'SIGN_OUT' }
  | { type: 'REFRESH_TOKEN'; token: AuthToken };

// Initial auth state
const initialAuthState: AuthState = {
  isLoading: true,
  isSignout: false,
  userToken: null,
  user: null,
  isAdmin: false,
};

// Auth reducer
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'RESTORE_TOKEN':
      return {
        ...state,
        userToken: action.token,
        user: action.user,
        isLoading: false,
        isAdmin: action.user?.role === 'admin',
      };
    case 'SIGN_IN':
      return {
        ...state,
        isSignout: false,
        userToken: action.token,
        user: action.user,
        isAdmin: action.user.role === 'admin',
      };
    case 'SIGN_OUT':
      return {
        ...state,
        isSignout: true,
        userToken: null,
        user: null,
        isAdmin: false,
      };
    case 'REFRESH_TOKEN':
      return {
        ...state,
        userToken: action.token,
      };
    default:
      return state;
  }
}

// Contexts
type AuthContextType = {
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => void;
  signUp: (username: string, password: string, role: 'driver' | 'passenger') => Promise<void>;
  refreshAuthToken: () => Promise<void>;
  user: User | null;
  isAdmin: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider component
function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  useEffect(() => {
    // Attempt to restore token on app load
    const bootstrapAsync = async () => {
      let userToken: AuthToken | null = null;
      let user: User | null = null;
      try {
        userToken = await apiClient.getStoredToken();
        if (userToken) {
          user = await apiClient.fetchCurrentUser(userToken);
        }
      } catch {
        // Token invalid or expired
        userToken = null;
        user = null;
      }
      dispatch({ type: 'RESTORE_TOKEN', token: userToken, user });
    };
    bootstrapAsync();
  }, []);

  const authContext: AuthContextType = {
    signIn: async (username, password) => {
      const { token, user } = await authenticate(username, password);
      await apiClient.storeToken(token);
      dispatch({ type: 'SIGN_IN', token, user });
    },
    signOut: () => {
      logout();
      dispatch({ type: 'SIGN_OUT' });
    },
    signUp: async (username, password, role) => {
      const { token, user } = await apiClient.registerUser(username, password, role);
      await apiClient.storeToken(token);
      dispatch({ type: 'SIGN_IN', token, user });
    },
    refreshAuthToken: async () => {
      if (!state.userToken) return;
      try {
        const newToken = await refreshToken(state.userToken.refreshToken);
        await apiClient.storeToken(newToken);
        dispatch({ type: 'REFRESH_TOKEN', token: newToken });
      } catch {
        dispatch({ type: 'SIGN_OUT' });
      }
    },
    user: state.user,
    isAdmin: state.isAdmin,
  };

  if (state.isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return <AuthContext.Provider value={authContext}>{children}</AuthContext.Provider>;
}

// Hook to use auth context
function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Main app component
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles />
      <AuthProvider>
        <StatusBar
          barStyle={Platform.OS === 'ios' ? 'dark-content' : 'light-content'}
          backgroundColor={theme.colors.background}
        />
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </ThemeProvider>
  );
}

// Root navigator component
function RootNavigator() {
  const { user, isAdmin } = useAuth();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        animationEnabled: true,
      }}
    >
      {user == null ? (
        // No user logged in
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
        </>
      ) : isAdmin ? (
        // Admin user
        <>
          <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ title: 'Admin Dashboard' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
          <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
        </>
      ) : (
        // Regular authenticated user (driver or passenger)
        <>
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Carpool Home' }} />
          <Stack.Screen name="RideDetails" component={RideDetailsScreen} options={{ title: 'Ride Details' }} />
          <Stack.Screen name="CreateRide" component={CreateRideScreen} options={{ title: 'Create Ride Offer' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
          <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
        </>
      )}
    </Stack.Navigator>
  );
}