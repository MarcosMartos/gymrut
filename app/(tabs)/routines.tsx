// app/(tabs)/routines.tsx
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
import { Routine, Exercise } from "../../src/types";
import {
  getAllRoutines,
  createRoutine,
  deleteRoutine,
  getAllExercises,
  getRoutineWithExercises,
} from "../../src/database/operations";

export default function RoutinesScreen() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);

  // Estados del formulario
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [routinesList, exercisesList] = await Promise.all([
        getAllRoutines(),
        getAllExercises(),
      ]);
      setRoutines(routinesList);
      setExercises(exercisesList);
    } catch (error) {
      console.error("Error al cargar datos:", error);
      Alert.alert("Error", "No se pudieron cargar los datos");
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const openModal = () => {
    setFormData({
      name: "",
      description: "",
    });
    setSelectedExercises([]);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setFormData({
      name: "",
      description: "",
    });
    setSelectedExercises([]);
  };

  const toggleExerciseSelection = (exercise: Exercise) => {
    setSelectedExercises((prev) => {
      const isSelected = prev.some((e) => e.id === exercise.id);
      if (isSelected) {
        return prev.filter((e) => e.id !== exercise.id);
      } else {
        return [...prev, exercise];
      }
    });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert("Error", "El nombre de la rutina es obligatorio");
      return;
    }

    if (selectedExercises.length === 0) {
      Alert.alert("Error", "Debes seleccionar al menos un ejercicio");
      return;
    }

    try {
      const exerciseIds = selectedExercises.map((e) => e.id!);
      await createRoutine(formData, exerciseIds);
      Alert.alert("Éxito", "Rutina creada correctamente");
      closeModal();
      loadData();
    } catch (error) {
      console.error("Error al crear rutina:", error);
      Alert.alert("Error", "No se pudo crear la rutina");
    }
  };

  const handleDelete = (routine: Routine) => {
    Alert.alert(
      "Confirmar eliminación",
      `¿Estás seguro de que quieres eliminar la rutina "${routine.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteRoutine(routine.id!);
              Alert.alert("Éxito", "Rutina eliminada correctamente");
              loadData();
            } catch (error) {
              console.error("Error al eliminar rutina:", error);
              Alert.alert("Error", "No se pudo eliminar la rutina");
            }
          },
        },
      ]
    );
  };

  const showRoutineDetail = async (routine: Routine) => {
    try {
      const routineWithExercises = await getRoutineWithExercises(routine.id!);
      setSelectedRoutine(routineWithExercises);
      setDetailModalVisible(true);
    } catch (error) {
      console.error("Error al cargar detalles de rutina:", error);
      Alert.alert("Error", "No se pudieron cargar los detalles de la rutina");
    }
  };

  const renderRoutine = ({ item }: { item: Routine }) => (
    <TouchableOpacity
      style={styles.routineCard}
      onPress={() => showRoutineDetail(item)}
    >
      <View style={styles.routineHeader}>
        <Text style={styles.routineName}>{item.name}</Text>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDelete(item)}
        >
          <Ionicons name="trash" size={20} color="#FF3B30" />
        </TouchableOpacity>
      </View>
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

  const renderExerciseSelection = ({ item }: { item: Exercise }) => {
    const isSelected = selectedExercises.some((e) => e.id === item.id);
    return (
      <TouchableOpacity
        style={[styles.exerciseItem, isSelected && styles.exerciseItemSelected]}
        onPress={() => toggleExerciseSelection(item)}
      >
        <View style={styles.exerciseItemContent}>
          <Text
            style={[
              styles.exerciseItemName,
              isSelected && styles.exerciseItemNameSelected,
            ]}
          >
            {item.name}
          </Text>
          <Text
            style={[
              styles.exerciseItemMuscle,
              isSelected && styles.exerciseItemMuscleSelected,
            ]}
          >
            {item.muscle_group}
          </Text>
        </View>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={routines}
        keyExtractor={(item) => item.id!.toString()}
        renderItem={renderRoutine}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="list-outline" size={64} color="#C7C7CC" />
            <Text style={styles.emptyText}>No hay rutinas</Text>
            <Text style={styles.emptySubtext}>
              Toca el botón + para crear tu primera rutina
            </Text>
          </View>
        }
      />

      {/* Botón flotante para agregar */}
      <TouchableOpacity style={styles.fab} onPress={openModal}>
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>

      {/* Modal para crear rutina */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeModal}>
              <Text style={styles.modalCancelButton}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nueva Rutina</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.modalSaveButton}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Nombre de la rutina</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) =>
                  setFormData({ ...formData, name: text })
                }
                placeholder="Ej: Rutina de Pecho y Tríceps"
                autoFocus
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Descripción (opcional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) =>
                  setFormData({ ...formData, description: text })
                }
                placeholder="Descripción de la rutina..."
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>
                Seleccionar ejercicios ({selectedExercises.length})
              </Text>
              {exercises.length === 0 ? (
                <View style={styles.noExercisesContainer}>
                  <Text style={styles.noExercisesText}>
                    No hay ejercicios disponibles
                  </Text>
                  <Text style={styles.noExercisesSubtext}>
                    Primero crea algunos ejercicios en la pestaña "Ejercicios"
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={exercises}
                  keyExtractor={(item) => item.id!.toString()}
                  renderItem={renderExerciseSelection}
                  style={styles.exerciseList}
                  maxHeight={300}
                />
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal de detalle de rutina */}
      <Modal
        visible={detailModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
              <Text style={styles.modalCancelButton}>Cerrar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Detalle de Rutina</Text>
            <View style={{ width: 60 }} />
          </View>

          {selectedRoutine && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.routineDetailCard}>
                <Text style={styles.routineDetailName}>
                  {selectedRoutine.name}
                </Text>
                {selectedRoutine.description && (
                  <Text style={styles.routineDetailDescription}>
                    {selectedRoutine.description}
                  </Text>
                )}
              </View>

              <View style={styles.exercisesSection}>
                <Text style={styles.sectionTitle}>
                  Ejercicios ({selectedRoutine.exercises?.length || 0})
                </Text>
                {selectedRoutine.exercises?.map((exercise, index) => (
                  <View key={exercise.id} style={styles.exerciseDetailCard}>
                    <View style={styles.exerciseNumber}>
                      <Text style={styles.exerciseNumberText}>{index + 1}</Text>
                    </View>
                    <View style={styles.exerciseDetailContent}>
                      <Text style={styles.exerciseDetailName}>
                        {exercise.name}
                      </Text>
                      <Text style={styles.exerciseDetailMuscle}>
                        {exercise.muscle_group}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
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
  routineCard: {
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
  routineHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  routineName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    flex: 1,
  },
  deleteButton: {
    padding: 8,
  },
  routineDescription: {
    fontSize: 14,
    color: "#8E8E93",
    marginBottom: 8,
    lineHeight: 20,
  },
  routineInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  exerciseCount: {
    fontSize: 14,
    color: "#8E8E93",
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#8E8E93",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#C7C7CC",
    marginTop: 8,
    textAlign: "center",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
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
  modalCancelButton: {
    fontSize: 16,
    color: "#FF3B30",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  modalSaveButton: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#E5E5E7",
  },
  textArea: {
    height: 80,
  },
  exerciseList: {
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E5E7",
  },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F2F2F7",
  },
  exerciseItemSelected: {
    backgroundColor: "#F0F8FF",
  },
  exerciseItemContent: {
    flex: 1,
  },
  exerciseItemName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
  exerciseItemNameSelected: {
    color: "#007AFF",
  },
  exerciseItemMuscle: {
    fontSize: 14,
    color: "#8E8E93",
    marginTop: 2,
  },
  exerciseItemMuscleSelected: {
    color: "#5AC8FA",
  },
  noExercisesContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 8,
    alignItems: "center",
  },
  noExercisesText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#8E8E93",
    textAlign: "center",
  },
  noExercisesSubtext: {
    fontSize: 14,
    color: "#C7C7CC",
    textAlign: "center",
    marginTop: 4,
  },
  routineDetailCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  routineDetailName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    marginBottom: 8,
  },
  routineDetailDescription: {
    fontSize: 16,
    color: "#8E8E93",
    lineHeight: 22,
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
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  exerciseNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  exerciseNumberText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  exerciseDetailContent: {
    flex: 1,
  },
  exerciseDetailName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
  exerciseDetailMuscle: {
    fontSize: 14,
    color: "#8E8E93",
    marginTop: 2,
  },
});
