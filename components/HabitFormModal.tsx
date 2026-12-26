import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  KINETIC_COLORS as colors,
  PrimaryButton,
} from '@/components/AuthControls';
import { HABIT_NAME_MAX_LENGTH } from '@/lib/habits';

type HabitFormProps = {
  title: string;
  initialName?: string;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
};

type HabitFormModalProps = HabitFormProps & {
  visible: boolean;
};

export function HabitFormModal({ visible, ...formProps }: HabitFormModalProps) {
  // The form is unmounted while hidden, so it starts fresh each time it opens.
  return visible ? <HabitForm {...formProps} /> : null;
}

function HabitForm({ title, initialName = '', onClose, onSave }: HabitFormProps) {
  const [name, setName] = useState(initialName);
  const [isSaving, setSaving] = useState(false);
  const isSavingRef = useRef(false);

  const handleClose = () => {
    if (!isSavingRef.current) {
      onClose();
    }
  };

  const handleSave = async () => {
    const trimmedName = name.trim();

    if (isSavingRef.current) {
      return;
    }

    if (!trimmedName) {
      Alert.alert('Check Habit Name', 'Enter a name for your habit.');
      return;
    }

    isSavingRef.current = true;
    setSaving(true);

    try {
      await onSave(trimmedName);
      onClose();
    } catch {
      Alert.alert('Habit Not Saved', 'Please check your connection and try again.');
    } finally {
      isSavingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close habit form"
        />

        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>HABIT TRACKER</Text>
              <Text style={styles.title}>{title}</Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close">
              <Ionicons name="close" size={25} color={colors.onSurface} />
            </Pressable>
          </View>

          <View style={styles.content}>
            <View style={styles.field}>
              <Text style={styles.label}>HABIT NAME</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Drink water"
                placeholderTextColor={colors.outline}
                maxLength={HABIT_NAME_MAX_LENGTH}
                editable={!isSaving}
                returnKeyType="done"
                onSubmitEditing={handleSave}
                accessibilityLabel="Habit name"
                style={styles.input}
              />
            </View>

            <PrimaryButton
              label="DONE"
              onPress={handleSave}
              loading={isSaving}
              loadingLabel="SAVING..."
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Centred rather than bottom-aligned, so the keyboard cannot cover the field.
  overlay: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.76)',
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: colors.background,
    borderTopWidth: 3,
    borderTopColor: colors.primary,
  },
  header: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    marginBottom: 4,
    color: colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.5,
  },
  title: {
    color: colors.onSurface,
    fontSize: 24,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    gap: 24,
    paddingBottom: 4,
  },
  field: {
    gap: 10,
  },
  label: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  input: {
    height: 48,
    paddingHorizontal: 14,
    backgroundColor: colors.surfaceHighest,
    color: colors.onSurface,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0,
  },
});
