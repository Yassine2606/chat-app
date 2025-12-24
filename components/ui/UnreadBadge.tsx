import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface UnreadBadgeProps {
  count: number;
  size?: 'small' | 'medium' | 'large';
}

export function UnreadBadge({ count, size = 'medium' }: UnreadBadgeProps) {
  if (count <= 0) {
    return null;
  }

  const displayCount = count > 99 ? '99+' : count.toString();

  const sizes = {
    small: {
      badgeSize: 20,
      fontSize: 11,
      padding: 2,
    },
    medium: {
      badgeSize: 28,
      fontSize: 13,
      padding: 4,
    },
    large: {
      badgeSize: 36,
      fontSize: 14,
      padding: 6,
    },
  };

  const sizeConfig = sizes[size];

  return (
    <View
      style={[
        styles.badge,
        {
          width: sizeConfig.badgeSize,
          height: sizeConfig.badgeSize,
          borderRadius: sizeConfig.badgeSize / 2,
          paddingHorizontal: sizeConfig.padding,
          paddingVertical: sizeConfig.padding,
        },
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          {
            fontSize: sizeConfig.fontSize,
          },
        ]}
      >
        {displayCount}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: '#FF5252',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 20,
    minHeight: 20,
  },
  badgeText: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
