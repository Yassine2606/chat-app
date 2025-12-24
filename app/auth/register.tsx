import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/lib';
import { AuthLayout } from '@/components';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Clear global error when component unmounts
  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  const validateEmail = (text: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(text);
  };

  const isNameValid = name.trim().length > 0;
  const isEmailValid = !email || validateEmail(email);
  const isPasswordValid = password.length >= 6;
  const isPasswordMatch = password === confirmPassword && password.length > 0;
  const isFormValid = isNameValid && isEmailValid && isPasswordValid && isPasswordMatch;

  const handleRegister = useCallback(async () => {
    setLocalError('');

    // Validate inputs
    if (!name.trim()) {
      setLocalError('Name is required');
      return;
    }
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
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters');
      return;
    }

    try {
      // Normalize email: lowercase and trim
      const normalizedEmail = email.toLowerCase().trim();
      await register(normalizedEmail, name.trim(), password);
      // Success - route to login screen with success message
      router.push({
        pathname: '/auth/login',
        params: { email: normalizedEmail, registered: 'true' },
      });
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.message || 'Registration failed';
      setLocalError(errorMessage);
    }
  }, [name, email, password, confirmPassword, register, router]);

  const handleLoginPress = useCallback(() => {
    clearError();
    setLocalError('');
    router.push('/auth/login');
  }, [router, clearError]);

  const displayError = localError || error;

  return (
    <AuthLayout>
      {/* Top Gradient Area */}
      <View className="bg-gradient-to-b from-blue-500 to-blue-400 px-6 py-16 rounded-b-3xl">
        <View className="mb-2">
          <View className="w-12 h-12 bg-white rounded-full items-center justify-center mb-4">
            <MaterialCommunityIcons name="account-multiple-outline" size={28} color="#3b82f6" />
          </View>
          <Text className="text-3xl font-bold text-white mb-2">Create Account</Text>
          <Text className="text-blue-50 text-base">Join Messenger today</Text>
        </View>
      </View>

      {/* Form Container */}
      <View className="px-6 py-8">
          {/* Error Message */}
          {displayError && (
            <View className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex-row items-start gap-3">
              <MaterialCommunityIcons name="alert-circle" size={20} color="#dc2626" />
              <Text className="text-red-700 font-medium flex-1">{displayError}</Text>
            </View>
          )}

          {/* Name Input */}
          <View className="mb-5">
            <Text className="text-gray-700 font-semibold mb-2 text-base">Full Name</Text>
            <View
              className={`flex-row items-center border-2 rounded-xl px-4 py-3 ${
                touched.name && !isNameValid ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
              }`}
            >
              <MaterialCommunityIcons name="account" size={20} color="#6b7280" />
              <TextInput
                style={{ flex: 1, marginLeft: 12 }}
                value={name}
                onChangeText={setName}
                onBlur={() => setTouched({ ...touched, name: true })}
                placeholder="John Doe"
                placeholderTextColor="#999"
                editable={!isLoading}
                className="text-gray-900 text-base"
              />
              {isNameValid && name && (
                <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
              )}
            </View>
          </View>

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
          <View className="mb-5">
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
            {password && password.length < 6 && (
              <Text className="text-orange-600 text-sm mt-1">At least 6 characters</Text>
            )}
          </View>

          {/* Confirm Password Input */}
          <View className="mb-6">
            <Text className="text-gray-700 font-semibold mb-2 text-base">Confirm Password</Text>
            <View
              className={`flex-row items-center border-2 rounded-xl px-4 py-3 ${
                confirmPassword && !isPasswordMatch ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
              }`}
            >
              <MaterialCommunityIcons name="lock-check" size={20} color="#6b7280" />
              <TextInput
                style={{ flex: 1, marginLeft: 12 }}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="••••••••"
                placeholderTextColor="#999"
                secureTextEntry={!showConfirmPassword}
                editable={!isLoading}
                className="text-gray-900 text-base"
              />
              <Pressable
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={!confirmPassword || isLoading}
              >
                <MaterialCommunityIcons
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={confirmPassword ? '#6b7280' : '#d1d5db'}
                />
              </Pressable>
            </View>
            {confirmPassword && !isPasswordMatch && (
              <Text className="text-red-600 text-sm mt-1">Passwords do not match</Text>
            )}
          </View>

          {/* Create Account Button */}
          <Pressable
            onPress={handleRegister}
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
                <Text className="text-white font-bold text-lg ml-2">Creating account...</Text>
              </>
            ) : (
              <Text className="text-white font-bold text-lg">Create Account</Text>
            )}
          </Pressable>

          {/* Divider */}
          <View className="flex-row items-center mb-6 gap-3">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="text-gray-400 text-sm">or</Text>
            <View className="flex-1 h-px bg-gray-300" />
          </View>

          {/* Login Link */}
          <View className="flex-row justify-center items-center gap-1 pb-4">
            <Text className="text-gray-600 text-base">Already have an account? </Text>
            <Pressable onPress={handleLoginPress} disabled={isLoading}>
              <Text className="text-blue-500 font-bold text-base">Log In</Text>
            </Pressable>
          </View>
        </View>
    </AuthLayout>
  );
}
