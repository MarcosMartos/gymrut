// app/(tabs)/workout.tsx
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Routine,
  WorkoutSet,
  Exercise,
  CompleteWorkout,
} from "../../src/types";
import {
  getAllRoutines,
  getRoutineWithExercises,
  createWorkout,
  saveWorkoutSet,
  updateWorkoutSet,
} from "../../src/database/operations";

interface WorkoutExerciseState {
  exercise: Exercise;
  sets: Array<{
    id?: number;
    set_number: number;
    reps: number;
    weight: number;
  }>;
}

export default function WorkoutScreen() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workoutModalVisible, setWorkoutModalVisible] = useState(false);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);

  // Estados del entrenamiento activo
  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null);
  const [currentWorkoutId, setCurrentWorkoutId] = useState<number | null>(null);
  const [workoutExercises, setWorkoutExercises] = useState<
    WorkoutExerciseState[]
  >([]);

  useEffect(() => {
    loadRoutines();
  }, []);

  const loadRoutines = async () => {
    try {
      setLoading(true);
      const routinesList = await getAllRoutines();
      setRoutines(routinesList);
    } catch (error) {
      console.error("Error al cargar rutinas:", error);
      Alert.alert("Error", "No se pudieron cargar las rutinas");
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadRoutines();
    setRefreshing(false);
  }, []);

  const startWorkout = async (routine: Routine) => {
    try {
      // Obtener la rutina con sus ejercicios
      const routineWithExercises = await getRoutineWithExercises(routine.id!);

      // Crear el entrenamiento en la base de datos
      const workoutId = await createWorkout({
        routine_id: routine.id!,
        notes: "",
      });

      // Inicializar el estado del entrenamiento
      const initialExercises: WorkoutExerciseState[] =
        routineWithExercises.exercises!.map((exercise) => ({
          exercise,
          sets: [
            {
              set_number: 1,
              reps: 0,
              weight: 0,
            },
          ],
        }));

      setActiveRoutine(routineWithExercises);
      setCurrentWorkoutId(workoutId);
      setWorkoutExercises(initialExercises);
      setIsWorkoutActive(true);
      setWorkoutModalVisible(false);
    } catch (error) {
      console.error("Error al iniciar entrenamiento:", error);
      Alert.alert("Error", "No se pudo iniciar el entrenamiento");
    }
  };

  const addSet = (exerciseIndex: number) => {
    setWorkoutExercises((prev) => {
      const updated = [...prev];
      const currentSets = updated[exerciseIndex].sets;
      const newSetNumber = currentSets.length + 1;

      updated[exerciseIndex] = {
        ...updated[exerciseIndex],
        sets: [
          ...currentSets,
          {
            set_number: newSetNumber,
            reps: 0,
            weight: 0,
          },
        ],
      };

      return updated;
    });
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    setWorkoutExercises((prev) => {
      const updated = [...prev];
      updated[exerciseIndex] = {
        ...updated[exerciseIndex],
        sets: updated[exerciseIndex].sets.filter(
          (_, index) => index !== setIndex
        ),
      };

      // Renumerar las series
      updated[exerciseIndex].sets = updated[exerciseIndex].sets.map(
        (set, index) => ({
          ...set,
          set_number: index + 1,
        })
      );

      return updated;
    });
  };

  const updateSet = (
    exerciseIndex: number,
    setIndex: number,
    field: "reps" | "weight",
    value: string
  ) => {
    const numericValue = parseFloat(value) || 0;

    setWorkoutExercises((prev) => {
      const updated = [...prev];
      updated[exerciseIndex].sets[setIndex] = {
        ...updated[exerciseIndex].sets[setIndex],
        [field]: numericValue,
      };
      return updated;
    });
  };

  const saveCurrentWorkout = async () => {
    if (!currentWorkoutId) return;

    try {
      // Guardar todas las series en la base de datos
      for (const workoutExercise of workoutExercises) {
        for (const set of workoutExercise.sets) {
          if (set.reps > 0 || set.weight > 0) {
            // Solo guardar series con datos
            await saveWorkoutSet({
              workout_id: currentWorkoutId,
              exercise_id: workoutExercise.exercise.id!,
              set_number: set.set_number,
              reps: set.reps,
              weight: set.weight,
            });
          }
        }
      }

      Alert.alert("Éxito", "Entrenamiento guardado correctamente");
      finishWorkout();
    } catch (error) {
      console.error("Error al guardar entrenamiento:", error);
      Alert.alert("Error", "No se pudo guardar el entrenamiento");
    }
  };

  const finishWorkout = () => {
    setIsWorkoutActive(false);
    setActiveRoutine(null);
    setCurrentWorkoutId(null);
    setWorkoutExercises([]);
  };

  const confirmFinishWorkout = () => {
    Alert.alert(
      "Finalizar Entrenamiento",
      "¿Quieres guardar y finalizar el entrenamiento actual?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Descartar", style: "destructive", onPress: finishWorkout },
        { text: "Guardar", onPress: saveCurrentWorkout },
      ]
    );
  };

  const renderRoutineSelection = ({ item }: { item: Routine }) => (
    <TouchableOpacity
      style={styles.routineCard}
      onPress={() => startWorkout(item)}
    >
      <Text style={styles.routineName}>{item.name}</Text>
      {item.description && (
        <Text style={styles.routineDescription}>{item.description}</Text>
      )}
      <View style={styles.routineInfo}>
        <Ionicons name="fitness" size={16} color="#8E8E93" />
        <Text style={styles.exerciseCount}>
          {item.exercise_names ? item.exercise_names.split(",").length : 0}{" "}
          ejercicios
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderWorkoutExercise = ({
    item,
    index,
  }: {
    item: WorkoutExerciseState;
    index: number;
  }) => (
    <View style={styles.exerciseCard}>
      <View style={styles.exerciseHeader}>
        <Text style={styles.exerciseName}>{item.exercise.name}</Text>
        <Text style={styles.muscleGroup}>{item.exercise.muscle_group}</Text>
      </View>

      {/* Headers de la tabla */}
      <View style={styles.tableHeader}>
        <Text style={styles.tableHeaderText}>Serie</Text>
        <Text style={styles.tableHeaderText}>Reps</Text>
        <Text style={styles.tableHeaderText}>Peso (kg)</Text>
        <Text style={styles.tableHeaderText}>Acción</Text>
      </View>

      {/* Series */}
      {item.sets.map((set, setIndex) => (
        <View key={setIndex} style={styles.setRow}>
          <Text style={styles.setNumber}>{set.set_number}</Text>

          <TextInput
            style={styles.setInput}
            value={set.reps.toString()}
            onChangeText={(text) => updateSet(index, setIndex, "reps", text)}
            keyboardType="numeric"
            placeholder="0"
          />

          <TextInput
            style={styles.setInput}
            value={set.weight.toString()}
            onChangeText={(text) => updateSet(index, setIndex, "weight", text)}
            keyboardType="decimal-pad"
            placeholder="0"
          />

          <TouchableOpacity
            style={styles.removeSetButton}
            onPress={() => removeSet(index, setIndex)}
            disabled={item.sets.length <= 1}
          >
            <Ionicons
              name="remove-circle"
              size={24}
              color={item.sets.length <= 1 ? "#C7C7CC" : "#FF3B30"}
            />
          </TouchableOpacity>
        </View>
      ))}

      {/* Botón para agregar serie */}
      <TouchableOpacity
        style={styles.addSetButton}
        onPress={() => addSet(index)}
      >
        <Ionicons name="add-circle" size={20} color="#007AFF" />
        <Text style={styles.addSetText}>Agregar serie</Text>
      </TouchableOpacity>
    </View>
  );

  if (isWorkoutActive && activeRoutine) {
    return (
      <View style={styles.container}>
        <View style={styles.workoutHeader}>
          <View>
            <Text style={styles.workoutTitle}>{activeRoutine.name}</Text>
            <Text style={styles.workoutSubtitle}>Entrenamiento en curso</Text>
          </View>
          <TouchableOpacity
            style={styles.finishButton}
            onPress={confirmFinishWorkout}
          >
            <Text style={styles.finishButtonText}>Finalizar</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={workoutExercises}
          keyExtractor={(item, index) => `${item.exercise.id}-${index}`}
          renderItem={renderWorkoutExercise}
          style={styles.workoutList}
          contentContainerStyle={styles.workoutListContent}
          showsVerticalScrollIndicator={false}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {routines.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="barbell-outline" size={64} color="#C7C7CC" />
          <Text style={styles.emptyText}>No hay rutinas disponibles</Text>
          <Text style={styles.emptySubtext}>
            Crea algunas rutinas en la pestaña "Rutinas" para empezar a entrenar
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.headerContainer}>
            <Text style={styles.headerTitle}>Selecciona una rutina</Text>
            <Text style={styles.headerSubtitle}>
              Elige la rutina que quieres entrenar hoy
            </Text>
          </View>

          <FlatList
            data={routines}
            keyExtractor={(item) => item.id!.toString()}
            renderItem={renderRoutineSelection}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            showsVerticalScrollIndicator={false}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  headerContainer: {
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E7",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#8E8E93",
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  routineCard: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  routineName: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  routineDescription: {
    fontSize: 16,
    color: "#8E8E93",
    marginBottom: 12,
    lineHeight: 22,
  },
  routineInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  exerciseCount: {
    fontSize: 16,
    color: "#8E8E93",
    marginLeft: 6,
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
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 16,
    color: "#C7C7CC",
    marginTop: 8,
    textAlign: "center",
    lineHeight: 22,
  },
  // Estilos del entrenamiento activo
  workoutHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E7",
  },
  workoutTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#000",
  },
  workoutSubtitle: {
    fontSize: 14,
    color: "#007AFF",
    marginTop: 2,
  },
  finishButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  finishButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  workoutList: {
    flex: 1,
  },
  workoutListContent: {
    padding: 16,
  },
  exerciseCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  exerciseHeader: {
    marginBottom: 16,
  },
  exerciseName: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  muscleGroup: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500",
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "#E5E5E7",
    marginBottom: 8,
  },
  tableHeaderText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#8E8E93",
    textAlign: "center",
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F2F2F7",
  },
  setNumber: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
    textAlign: "center",
  },
  setInput: {
    flex: 1,
    backgroundColor: "#F2F2F7",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 16,
    textAlign: "center",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "#E5E5E7",
  },
  removeSetButton: {
    flex: 1,
    alignItems: "center",
    padding: 4,
  },
  addSetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginTop: 8,
    backgroundColor: "#F0F8FF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#007AFF",
    borderStyle: "dashed",
  },
  addSetText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "500",
    marginLeft: 6,
  },
});
