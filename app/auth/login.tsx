import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/lib';
import { AuthLayout } from '@/components';

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { login, isLoading, error, clearError } = useAuthStore();

  const [email, setEmail] = useState(params.email ? String(params.email) : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Clear global error when component unmounts
  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  // Show success message if coming from signup
  useEffect(() => {
    if (params.registered === 'true') {
      setSuccessMessage('Account created successfully! Please log in.');
      const timer = setTimeout(() => setSuccessMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [params.registered]);

  const validateEmail = (text: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(text);
  };

  const isEmailValid = !email || validateEmail(email);
  const isPasswordValid = password.length >= 6;
  const isFormValid = isEmailValid && password.length > 0;

  const handleLogin = useCallback(async () => {
    setLocalError('');

    if (!email.trim()) {
      setLocalError('Email is required');
      return;
    }
    if (!validateEmail(email)) {
      setLocalError('Please enter a valid email');
      return;
    }
    if (!password.trim()) {
      setLocalError('Password is required');
      return;
    }

    try {
      const normalizedEmail = email.toLowerCase().trim();
      await login(normalizedEmail, password);
      // Router will automatically navigate based on auth state change
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || 'Login failed';
      
      // Provide helpful error messages based on backend response
      if (errorMsg === 'User not found') {
        setLocalError("We couldn't find an account with this email. Create a new account to get started.");
      } else if (errorMsg === 'Invalid password') {
        setLocalError('Incorrect password. Please try again or create a new account.');
      } else {
        setLocalError(errorMsg);
      }
    }
  }, [email, password, login]);

  const handleRegisterPress = useCallback(() => {
    clearError();
    setLocalError('');
    router.push('/auth/register');
  }, [router, clearError]);

  const displayError = localError || error;

  return (
    <AuthLayout>
      {/* Top Gradient Area */}
      <View className="bg-gradient-to-b from-blue-500 to-blue-400 px-6 py-16 rounded-b-3xl">
        <View className="mb-2">
          <View className="w-12 h-12 bg-white rounded-full items-center justify-center mb-4">
            <MaterialCommunityIcons name="account-multiple" size={28} color="#3b82f6" />
          </View>
          <Text className="text-4xl font-bold text-white mb-2">Messenger</Text>
          <Text className="text-blue-50 text-lg">Stay connected with friends</Text>
        </View>
      </View>

      {/* Form Container */}
      <View className="px-6 py-8">
          {/* Success Message */}
          {successMessage && (
            <View className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex-row items-start gap-3">
              <MaterialCommunityIcons name="check-circle" size={20} color="#059669" />
              <Text className="text-green-700 font-medium flex-1">{successMessage}</Text>
            </View>
          )}

          {/* Error Message */}
          {displayError && (
            <View className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex-row items-start gap-3">
              <MaterialCommunityIcons name="alert-circle" size={20} color="#dc2626" />
              <Text className="text-red-700 font-medium flex-1">{displayError}</Text>
            </View>
          )}

          {/* Email Input */}
          <View className="mb-5">
            <Text className="text-gray-700 font-semibold mb-2 text-base">Email</Text>
            <View
              className={`flex-row items-center border-2 rounded-xl px-4 py-3 ${
                touched.email && !isEmailValid ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
              }`}
            >
              <MaterialCommunityIcons name="email" size={20} color="#6b7280" />
              <TextInput
                style={{ flex: 1, marginLeft: 12 }}
                value={email}
                onChangeText={setEmail}
                onBlur={() => setTouched({ ...touched, email: true })}
                placeholder="your@email.com"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
                className="text-gray-900 text-base"
              />
              {isEmailValid && email && (
                <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
              )}
            </View>
            {touched.email && !isEmailValid && (
              <Text className="text-red-600 text-sm mt-1">Please enter a valid email</Text>
            )}
          </View>

          {/* Password Input */}
          <View className="mb-2">
            <Text className="text-gray-700 font-semibold mb-2 text-base">Password</Text>
            <View className="flex-row items-center border-2 border-gray-200 rounded-xl px-4 py-3 bg-gray-50">
              <MaterialCommunityIcons name="lock" size={20} color="#6b7280" />
              <TextInput
                style={{ flex: 1, marginLeft: 12 }}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#999"
                secureTextEntry={!showPassword}
                editable={!isLoading}
                className="text-gray-900 text-base"
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} disabled={!password || isLoading}>
                <MaterialCommunityIcons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={password ? '#6b7280' : '#d1d5db'}
                />
              </Pressable>
            </View>
          </View>

          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-gray-600 text-sm">Minimum 6 characters</Text>
            <Pressable>
              <Text className="text-blue-500 font-semibold text-sm">Forgot password?</Text>
            </Pressable>
          </View>

          {/* Login Button */}
          <Pressable
            onPress={handleLogin}
            disabled={!isFormValid || isLoading}
            className={`rounded-xl py-4 flex-row items-center justify-center mb-4 ${
              isFormValid && !isLoading
                ? 'bg-blue-500 active:bg-blue-600'
                : 'bg-blue-300'
            }`}
          >
            {isLoading ? (
              <>
                <ActivityIndicator size="small" color="white" />
                <Text className="text-white font-bold text-lg ml-2">Logging in...</Text>
              </>
            ) : (
              <Text className="text-white font-bold text-lg">Log In</Text>
            )}
          </Pressable>

          {/* Divider */}
          <View className="flex-row items-center mb-6 gap-3">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="text-gray-400 text-sm">or</Text>
            <View className="flex-1 h-px bg-gray-300" />
          </View>

          {/* Demo Login Button */}
          <Pressable
            onPress={async () => {
              setEmail('test@example.com');
              setPassword('password123');
              await new Promise(resolve => setTimeout(resolve, 100));
              setLocalError('');
              try {
                await login('test@example.com', 'password123');
              } catch (err: any) {
                const errorMsg = err.response?.data?.error || err.message || 'Login failed';
                if (errorMsg === 'User not found') {
                  setLocalError("Demo account not found. Please create an account first.");
                } else if (errorMsg === 'Invalid password') {
                  setLocalError('Demo account password incorrect.');
                } else {
                  setLocalError(errorMsg);
                }
              }
            }}
            disabled={isLoading}
            className="rounded-xl py-3 flex-row items-center justify-center mb-6 bg-gray-100"
          >
            <MaterialCommunityIcons name="test-tube" size={18} color="#6b7280" />
            <Text className="text-gray-700 font-semibold text-base ml-2">Try Demo Account</Text>
          </Pressable>

          {/* Register Link */}
          <View className="flex-row justify-center items-center gap-1">
            <Text className="text-gray-600 text-base">New to Messenger? </Text>
            <Pressable onPress={handleRegisterPress} disabled={isLoading}>
              <Text className="text-blue-500 font-bold text-base">Create Account</Text>
            </Pressable>
          </View>
        </View>
    </AuthLayout>
  );
}
