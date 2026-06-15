import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../lib/config'

interface AgentStepsProps {
  completed: string[]
  active: string | null
}

export function AgentSteps({ completed, active }: AgentStepsProps) {
  if (!completed.length && !active) return null
  return (
    <View style={styles.container}>
      {completed.map((step, i) => (
        <View key={i} style={[styles.chip, styles.chipDone]}>
          <Text style={styles.checkmark}>✓</Text>
          <Text style={styles.chipDoneText}>{step}</Text>
        </View>
      ))}
      {active && (
        <View style={[styles.chip, styles.chipActive]}>
          <ActivityIndicator size={12} color={COLORS.chipActiveText} />
          <Text style={styles.chipActiveText}>{active}</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
    marginBottom: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipDone: {
    backgroundColor: COLORS.chipDoneBg,
    borderColor: COLORS.chipDoneBorder,
  },
  chipActive: {
    backgroundColor: COLORS.chipActiveBg,
    borderColor: COLORS.chipActiveBorder,
  },
  checkmark: {
    color: COLORS.chipDoneText,
    fontSize: 11,
    fontWeight: '700',
  },
  chipDoneText: {
    color: COLORS.chipDoneText,
    fontSize: 12,
  },
  chipActiveText: {
    color: COLORS.chipActiveText,
    fontSize: 12,
  },
})
