import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  ConcentrationUnit,
  convertMass,
  convertVolume,
  formatResult,
  MASS_UNITS,
  MassUnit,
  mgToMl,
  VOLUME_UNITS,
  VolumeUnit,
} from "@/utils/unitConversions";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Mode = "volume" | "mass" | "dose";

interface UnitConverterProps {
  visible: boolean;
  onClose: () => void;
  /** Called when the user taps "Use this value". Receives a formatted string like "5.42 mL". */
  onApply?: (value: string) => void;
}

export function UnitConverter({
  visible,
  onClose,
  onApply,
}: UnitConverterProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [mode, setMode] = useState<Mode>("volume");

  // Volume / Mass shared state
  const [input, setInput] = useState("");
  const [volFrom, setVolFrom] = useState<VolumeUnit>("oz");
  const [volTo, setVolTo] = useState<VolumeUnit>("mL");
  const [massFrom, setMassFrom] = useState<MassUnit>("oz");
  const [massTo, setMassTo] = useState<MassUnit>("g");

  // Dose calculator state
  const [doseMg, setDoseMg] = useState("");
  const [concentration, setConcentration] = useState("");
  const [concentrationUnit, setConcentrationUnit] =
    useState<ConcentrationUnit>("mg/mL");

  const result = useMemo(() => {
    if (mode === "volume") {
      const n = parseFloat(input);
      if (isNaN(n)) return null;
      const r = convertVolume(n, volFrom, volTo);
      return { value: formatResult(r), unit: volTo };
    }
    if (mode === "mass") {
      const n = parseFloat(input);
      if (isNaN(n)) return null;
      const r = convertMass(n, massFrom, massTo);
      return { value: formatResult(r), unit: massTo };
    }
    // dose
    const dose = parseFloat(doseMg);
    const conc = parseFloat(concentration);
    if (isNaN(dose) || isNaN(conc) || conc <= 0) return null;
    const r = mgToMl(dose, conc, concentrationUnit);
    return { value: formatResult(r), unit: "mL" };
  }, [
    mode,
    input,
    volFrom,
    volTo,
    massFrom,
    massTo,
    doseMg,
    concentration,
    concentrationUnit,
  ]);

  const swap = () => {
    if (mode === "volume") {
      setVolFrom(volTo);
      setVolTo(volFrom);
    } else if (mode === "mass") {
      setMassFrom(massTo);
      setMassTo(massFrom);
    }
  };

  const handleApply = () => {
    if (!result || !onApply) return;
    onApply(`${result.value} ${result.unit}`);
    onClose();
  };

  const renderUnitChips = <T extends string>(
    units: readonly T[],
    selected: T,
    onSelect: (u: T) => void,
  ) => (
    <View style={styles.chipsRow}>
      {units.map((u) => {
        const isSelected = u === selected;
        return (
          <TouchableOpacity
            key={u}
            onPress={() => onSelect(u)}
            style={[
              styles.chip,
              {
                borderColor: isSelected ? colors.tint : colors.border,
                backgroundColor: isSelected ? colors.tint : "transparent",
              },
            ]}
          >
            <Text
              style={{
                color: isSelected ? "#fff" : colors.text,
                fontSize: 14,
                fontWeight: "600",
              }}
            >
              {u}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const tabBtn = (m: Mode, label: string) => {
    const active = mode === m;
    return (
      <TouchableOpacity
        key={m}
        onPress={() => setMode(m)}
        style={[
          styles.tab,
          {
            borderBottomColor: active ? colors.tint : "transparent",
          },
        ]}
      >
        <Text
          style={{
            color: active ? colors.tint : colors.textSecondary,
            fontWeight: "600",
            fontSize: 15,
          }}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View
            style={[styles.header, { borderBottomColor: colors.border }]}
          >
            <Text style={[styles.title, { color: colors.text }]}>
              Unit Converter
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View
            style={[styles.tabs, { borderBottomColor: colors.border }]}
          >
            {tabBtn("volume", "Volume")}
            {tabBtn("mass", "Weight")}
            {tabBtn("dose", "Dose")}
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={{ paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
          >
            {mode !== "dose" ? (
              <>
                <Text style={[styles.label, { color: colors.text }]}>
                  Amount
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="Enter amount"
                  placeholderTextColor={colors.placeholder}
                  value={input}
                  onChangeText={setInput}
                  keyboardType="decimal-pad"
                />

                <Text style={[styles.label, { color: colors.text }]}>From</Text>
                {mode === "volume"
                  ? renderUnitChips(VOLUME_UNITS, volFrom, setVolFrom)
                  : renderUnitChips(MASS_UNITS, massFrom, setMassFrom)}

                <TouchableOpacity
                  style={[styles.swapBtn, { borderColor: colors.border }]}
                  onPress={swap}
                >
                  <Ionicons
                    name="swap-vertical"
                    size={18}
                    color={colors.tint}
                  />
                  <Text style={{ color: colors.tint, fontWeight: "600" }}>
                    Swap
                  </Text>
                </TouchableOpacity>

                <Text style={[styles.label, { color: colors.text }]}>To</Text>
                {mode === "volume"
                  ? renderUnitChips(VOLUME_UNITS, volTo, setVolTo)
                  : renderUnitChips(MASS_UNITS, massTo, setMassTo)}
              </>
            ) : (
              <>
                <Text style={[styles.helper, { color: colors.textSecondary }]}>
                  Calculates how many mL to give for a target mg dose at the
                  medication's concentration.
                </Text>

                <Text style={[styles.label, { color: colors.text }]}>
                  Dose (mg)
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="e.g. 5"
                  placeholderTextColor={colors.placeholder}
                  value={doseMg}
                  onChangeText={setDoseMg}
                  keyboardType="decimal-pad"
                />

                <Text style={[styles.label, { color: colors.text }]}>
                  Concentration
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="e.g. 22.7 or 2.27"
                  placeholderTextColor={colors.placeholder}
                  value={concentration}
                  onChangeText={setConcentration}
                  keyboardType="decimal-pad"
                />

                <Text style={[styles.label, { color: colors.text }]}>
                  Concentration unit
                </Text>
                {renderUnitChips(
                  ["mg/mL", "mg/cc", "%"] as const,
                  concentrationUnit,
                  setConcentrationUnit,
                )}
              </>
            )}

            <View
              style={[
                styles.resultBox,
                {
                  backgroundColor: colors.backgroundSecondary,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[styles.resultLabel, { color: colors.textSecondary }]}
              >
                Result
              </Text>
              <Text style={[styles.resultValue, { color: colors.text }]}>
                {result ? `${result.value} ${result.unit}` : "—"}
              </Text>
            </View>

            {onApply && (
              <TouchableOpacity
                disabled={!result}
                onPress={handleApply}
                style={[
                  styles.applyBtn,
                  {
                    backgroundColor: result ? colors.tint : colors.border,
                  },
                ]}
              >
                <Text style={styles.applyBtnText}>Use this value</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    maxHeight: "85%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: "600" },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 2,
  },
  body: { padding: 16 },
  helper: { fontSize: 13, marginBottom: 12, lineHeight: 18 },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: 12,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  swapBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    marginTop: 12,
  },
  resultBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  resultLabel: { fontSize: 13, marginBottom: 4 },
  resultValue: { fontSize: 28, fontWeight: "700" },
  applyBtn: {
    marginTop: 16,
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  applyBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
