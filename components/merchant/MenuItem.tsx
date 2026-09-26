
import React from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import {
  ChevronRight,
} from "lucide-react-native";

import {
  Colors,
} from "../../constants/colors";

import {
  Spacing,
} from "../../constants/spacing";

import {
  useTheme,
} from "../../lib/settings/ThemeContext";

interface MenuItemProps {

  title: string;

  icon: React.ReactNode;

  onPress?: () => void;

  danger?: boolean;

}

export default function MenuItem({

  title,

  icon,

  onPress,

  danger = false,

}: MenuItemProps) {

  const {
    darkMode,
  } = useTheme();

  const backgroundColor =
    darkMode
      ? "#1E293B"
      : Colors.card;

  const iconBackground =
    darkMode
      ? "#334155"
      : Colors.background;

  const textColor =
    darkMode
      ? "#F8FAFC"
      : Colors.text;

  const arrowColor =
    danger
      ? Colors.danger
      : darkMode
        ? "#94A3B8"
        : Colors.textSecondary;

  return (

    <TouchableOpacity

      style={[
        styles.container,
        {
          backgroundColor,
        },
      ]}

      onPress={onPress}

      activeOpacity={0.7}

    >

      {/* =================================================
          PARTIE GAUCHE
          ================================================= */}

      <View style={styles.left}>

        <View
          style={[
            styles.iconBox,
            {
              backgroundColor:
                iconBackground,
            },
          ]}
        >

          {icon}

        </View>

        <Text

          style={[
            styles.title,
            {
              color: danger
                ? Colors.danger
                : textColor,
            },
          ]}

          numberOfLines={1}

        >

          {title}

        </Text>

      </View>

      {/* =================================================
          FLÈCHE
          ================================================= */}

      <ChevronRight

        size={22}

        color={arrowColor}

      />

    </TouchableOpacity>

  );
}

const styles = StyleSheet.create({

  container: {

    borderRadius:
      Spacing.borderRadiusMedium,

    padding:
      Spacing.lg,

    flexDirection:
      "row",

    alignItems:
      "center",

    justifyContent:
      "space-between",

    marginBottom:
      Spacing.sm,

  },

  left: {

    flexDirection:
      "row",

    alignItems:
      "center",

    flex: 1,

  },

  iconBox: {

    width: 40,

    height: 40,

    borderRadius: 20,

    justifyContent:
      "center",

    alignItems:
      "center",

  },

  title: {

    marginLeft:
      Spacing.md,

    fontSize: 16,

    fontWeight: "600",

    flexShrink: 1,

  },

});

