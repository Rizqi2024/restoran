import { ReactNode } from "react";
import { StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View } from "react-native";

export const palette = {
  background: "#131313",
  surface: "#1c1b1b",
  surfaceSoft: "#2a2a2a",
  surfaceHigh: "#353535",
  border: "#57423a",
  outline: "#a58b81",
  text: "#e5e2e1",
  muted: "#dec0b5",
  primary: "#ffb596",
  primaryDark: "#c05621",
  onPrimary: "#581e00",
  gold: "#e9c349",
  goldDark: "#af8d11",
  success: "#66d38f",
  danger: "#ffb4ab",
  info: "#c8c6c6",
};

export function ScreenHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.header}>
      <Text style={styles.eyebrow}>restoQi</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="#94a3b8"
      {...props}
      style={[styles.input, props.editable === false && styles.inputDisabled, props.style]}
    />
  );
}

export function PrimaryButton({
  title,
  onPress,
  variant = "primary",
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "success" | "danger" | "info" | "ghost";
  disabled?: boolean;
  style?: object;
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        variant === "success" && styles.successButton,
        variant === "danger" && styles.dangerButton,
        variant === "info" && styles.infoButton,
        variant === "ghost" && styles.ghostButton,
        disabled && styles.disabledButton,
        style,
      ]}
    >
      <Text style={[styles.buttonText, variant === "ghost" && styles.ghostButtonText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export function SummaryTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "primary" | "success" | "info";
}) {
  return (
    <View style={[styles.tile, tone === "primary" && styles.tilePrimary, tone === "success" && styles.tileSuccess, tone === "info" && styles.tileInfo]}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 18,
    marginTop: 35,
  },
  eyebrow: {
    color: palette.gold,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  title: {
    color: palette.text,
    fontFamily: "serif",
    fontSize: 32,
    fontWeight: "800",
  },
  subtitle: {
    color: palette.muted,
    lineHeight: 22,
    marginTop: 6,
  },
  card: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
  },
  input: {
    backgroundColor: palette.surfaceSoft,
    borderColor: palette.border,
    borderRadius: 999,
    borderWidth: 1,
    color: palette.text,
    marginBottom: 12,
    padding: 14,
  },
  inputDisabled: {
    backgroundColor: palette.surfaceHigh,
    color: palette.muted,
  },
  button: {
    alignItems: "center",
    backgroundColor: palette.primaryDark,
    borderRadius: 999,
    minHeight: 50,
    justifyContent: "center",
    padding: 14,
  },
  successButton: {
    backgroundColor: palette.goldDark,
  },
  dangerButton: {
    backgroundColor: "#93000a",
  },
  infoButton: {
    backgroundColor: palette.surfaceHigh,
    borderColor: palette.outline,
    borderWidth: 1,
  },
  ghostButton: {
    backgroundColor: "transparent",
    borderColor: palette.gold,
    borderWidth: 1,
  },
  disabledButton: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  ghostButtonText: {
    color: palette.gold,
  },
  tile: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minWidth: 145,
    padding: 14,
  },
  tilePrimary: {
    backgroundColor: "#3b1b10",
    borderColor: palette.primaryDark,
  },
  tileSuccess: {
    backgroundColor: "#342800",
    borderColor: palette.goldDark,
  },
  tileInfo: {
    backgroundColor: palette.surfaceSoft,
    borderColor: palette.outline,
  },
  tileLabel: {
    color: palette.muted,
    fontSize: 13,
  },
  tileValue: {
    color: palette.text,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 6,
  },
});
