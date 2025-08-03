// app/(tabs)/history.tsx
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CompleteWorkout } from "../../src/types";
import { getWorkoutHistory } from "../../src/database/operations";

export default function HistoryScreen() {
  const [workouts, setWorkouts] = useState<CompleteWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] =
    useState<CompleteWorkout | null>(null);

  useEffect(() => {
    loadWorkoutHistory();
  }, []);

  const loadWorkoutHistory = async () => {
    try {
      setLoading(true);
      const history = await getWorkoutHistory();
      setWorkouts(history);
    } catch (error) {
      console.error("Error al cargar historial:", error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadWorkoutHistory();
    setRefreshing(false);
  }, []);

  const showWorkoutDetail = (workout: CompleteWorkout) => {
    setSelectedWorkout(workout);
    setDetailModalVisible(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Resetear horas para comparar solo fechas
    const workoutDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
    const todayDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const yesterdayDate = new Date(
      yesterday.getFullYear(),
      yesterday.getMonth(),
      yesterday.getDate()
    );

    if (workoutDate.getTime() === todayDate.getTime()) {
      return `Hoy • ${date.toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    } else if (workoutDate.getTime() === yesterdayDate.getTime()) {
      return `Ayer • ${date.toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    } else {
      return date.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  };

  const calculateWorkoutStats = (workout: CompleteWorkout) => {
    let totalSets = 0;
    let totalWeight = 0;
    let totalReps = 0;

    workout.exercises.forEach((exerciseData) => {
      exerciseData.sets.forEach((set) => {
        totalSets++;
        totalWeight += set.weight * set.reps;
        totalReps += set.reps;
      });
    });

    return { totalSets, totalWeight, totalReps };
  };

  const renderWorkout = ({ item }: { item: CompleteWorkout }) => {
    const stats = calculateWorkoutStats(item);

    return (
      <TouchableOpacity
        style={styles.workoutCard}
        onPress={() => showWorkoutDetail(item)}
      >
        <View style={styles.workoutHeader}>
          <View style={styles.workoutInfo}>
            <Text style={styles.routineName}>{item.routine?.name}</Text>
            <Text style={styles.workoutDate}>{formatDate(item.date!)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
        </View>

        <View style={styles.workoutStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{item.exercises.length}</Text>
            <Text style={styles.statLabel}>Ejercicios</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.totalSets}</Text>
            <Text style={styles.statLabel}>Series</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {Math.round(stats.totalWeight)}
            </Text>
            <Text style={styles.statLabel}>kg Total</Text>
          </View>
        </View>

        {item.notes && (
          <Text style={styles.workoutNotes} numberOfLines={2}>
            {item.notes}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderExercideDetail = (exerciseData: any, index: number) => (
    <View key={index} style={styles.exerciseDetailCard}>
      <View style={styles.exerciseDetailHeader}>
        <Text style={styles.exerciseDetailName}>
          {exerciseData.exercise.name}
        </Text>
        <Text style={styles.exerciseDetailMuscle}>
          {exerciseData.exercise.muscle_group}
        </Text>
      </View>

      <View style={styles.setsContainer}>
        <View style={styles.setsHeader}>
          <Text style={styles.setsHeaderText}>Serie</Text>
          <Text style={styles.setsHeaderText}>Reps</Text>
          <Text style={styles.setsHeaderText}>Peso</Text>
          <Text style={styles.setsHeaderText}>Volumen</Text>
        </View>

        {exerciseData.sets.map((set: any, setIndex: number) => (
          <View key={setIndex} style={styles.setDetailRow}>
            <Text style={styles.setDetailText}>{set.set_number}</Text>
            <Text style={styles.setDetailText}>{set.reps}</Text>
            <Text style={styles.setDetailText}>{set.weight} kg</Text>
            <Text style={styles.setDetailText}>
              {Math.round(set.weight * set.reps)} kg
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {workouts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="time-outline" size={64} color="#C7C7CC" />
          <Text style={styles.emptyText}>No hay entrenamientos</Text>
          <Text style={styles.emptySubtext}>
            Tus entrenamientos completados aparecerán aquí
          </Text>
        </View>
      ) : (
        <FlatList
          data={workouts}
          keyExtractor={(item) => item.id!.toString()}
          renderItem={renderWorkout}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modal de detalle del entrenamiento */}
      <Modal
        visible={detailModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
              <Text style={styles.modalCloseButton}>Cerrar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Detalle del Entrenamiento</Text>
            <View style={{ width: 60 }} />
          </View>

          {selectedWorkout && (
            <ScrollView style={styles.modalContent}>
              {/* Información general */}
              <View style={styles.workoutDetailHeader}>
                <Text style={styles.workoutDetailTitle}>
                  {selectedWorkout.routine?.name}
                </Text>
                <Text style={styles.workoutDetailDate}>
                  {formatDate(selectedWorkout.date!)}
                </Text>

                {selectedWorkout.routine?.description && (
                  <Text style={styles.workoutDetailDescription}>
                    {selectedWorkout.routine.description}
                  </Text>
                )}
              </View>

              {/* Estadísticas del entrenamiento */}
              <View style={styles.statsCard}>
                <Text style={styles.statsTitle}>Resumen del Entrenamiento</Text>
                <View style={styles.statsGrid}>
                  {(() => {
                    const stats = calculateWorkoutStats(selectedWorkout);
                    return (
                      <>
                        <View style={styles.statsGridItem}>
                          <Text style={styles.statsGridNumber}>
                            {selectedWorkout.exercises.length}
                          </Text>
                          <Text style={styles.statsGridLabel}>Ejercicios</Text>
                        </View>
                        <View style={styles.statsGridItem}>
                          <Text style={styles.statsGridNumber}>
                            {stats.totalSets}
                          </Text>
                          <Text style={styles.statsGridLabel}>
                            Series Totales
                          </Text>
                        </View>
                        <View style={styles.statsGridItem}>
                          <Text style={styles.statsGridNumber}>
                            {stats.totalReps}
                          </Text>
                          <Text style={styles.statsGridLabel}>
                            Repeticiones
                          </Text>
                        </View>
                        <View style={styles.statsGridItem}>
                          <Text style={styles.statsGridNumber}>
                            {Math.round(stats.totalWeight)}
                          </Text>
                          <Text style={styles.statsGridLabel}>kg Volumen</Text>
                        </View>
                      </>
                    );
                  })()}
                </View>
              </View>

              {/* Ejercicios del entrenamiento */}
              <View style={styles.exercisesSection}>
                <Text style={styles.sectionTitle}>Ejercicios Realizados</Text>
                {selectedWorkout.exercises.map((exerciseData, index) =>
                  renderExercideDetail(exerciseData, index)
                )}
              </View>

              {selectedWorkout.notes && (
                <View style={styles.notesSection}>
                  <Text style={styles.sectionTitle}>Notas</Text>
                  <Text style={styles.notesText}>{selectedWorkout.notes}</Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  workoutCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  workoutHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  routineName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  workoutDate: {
    fontSize: 14,
    color: "#8E8E93",
  },
  workoutStats: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#007AFF",
  },
  statLabel: {
    fontSize: 12,
    color: "#8E8E93",
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#E5E5E7",
  },
  workoutNotes: {
    fontSize: 14,
    color: "#8E8E93",
    marginTop: 8,
    fontStyle: "italic",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#8E8E93",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 16,
    color: "#C7C7CC",
    marginTop: 8,
    textAlign: "center",
  },
  // Estilos del modal
  modalContainer: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E7",
  },
  modalCloseButton: {
    fontSize: 16,
    color: "#007AFF",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  workoutDetailHeader: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  workoutDetailTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    marginBottom: 4,
  },
  workoutDetailDate: {
    fontSize: 16,
    color: "#8E8E93",
    marginBottom: 12,
  },
  workoutDetailDescription: {
    fontSize: 16,
    color: "#8E8E93",
    lineHeight: 22,
  },
  statsCard: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  statsGridItem: {
    width: "50%",
    alignItems: "center",
    marginBottom: 16,
  },
  statsGridNumber: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#007AFF",
  },
  statsGridLabel: {
    fontSize: 14,
    color: "#8E8E93",
    marginTop: 4,
  },
  exercisesSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  exerciseDetailCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  exerciseDetailHeader: {
    marginBottom: 12,
  },
  exerciseDetailName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  exerciseDetailMuscle: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500",
  },
  setsContainer: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 12,
  },
  setsHeader: {
    flexDirection: "row",
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E7",
    marginBottom: 8,
  },
  setsHeaderText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#8E8E93",
    textAlign: "center",
  },
  setDetailRow: {
    flexDirection: "row",
    paddingVertical: 6,
  },
  setDetailText: {
    flex: 1,
    fontSize: 16,
    color: "#000",
    textAlign: "center",
  },
  notesSection: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  notesText: {
    fontSize: 16,
    color: "#8E8E93",
    lineHeight: 22,
    fontStyle: "italic",
  },
});
