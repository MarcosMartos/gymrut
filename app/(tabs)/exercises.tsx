// app/(tabs)/exercises.tsx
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
import { Exercise, MUSCLE_GROUPS } from "../../src/types";
import {
  getAllExercises,
  createExercise,
  updateExercise,
  deleteExercise,
} from "../../src/database/operations";

export default function ExercisesScreen() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string>("");

  // Estados del formulario
  const [formData, setFormData] = useState({
    name: "",
    muscle_group: MUSCLE_GROUPS[0],
    description: "",
  });

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      setLoading(true);
      const exercisesList = await getAllExercises();
      setExercises(exercisesList);
    } catch (error) {
      console.error("Error al cargar ejercicios:", error);
      Alert.alert("Error", "No se pudieron cargar los ejercicios");
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadExercises();
    setRefreshing(false);
  }, []);

  const openModal = (exercise?: Exercise) => {
    if (exercise) {
      setEditingExercise(exercise);
      setFormData({
        name: exercise.name,
        muscle_group: exercise.muscle_group,
        description: exercise.description || "",
      });
    } else {
      setEditingExercise(null);
      setFormData({
        name: "",
        muscle_group: MUSCLE_GROUPS[0],
        description: "",
      });
    }
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingExercise(null);
    setFormData({
      name: "",
      muscle_group: MUSCLE_GROUPS[0],
      description: "",
    });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert("Error", "El nombre del ejercicio es obligatorio");
      return;
    }

    try {
      if (editingExercise) {
        await updateExercise(editingExercise.id!, formData);
        Alert.alert("Éxito", "Ejercicio actualizado correctamente");
      } else {
        await createExercise(formData);
        Alert.alert("Éxito", "Ejercicio creado correctamente");
      }
      closeModal();
      loadExercises();
    } catch (error) {
      console.error("Error al guardar ejercicio:", error);
      Alert.alert("Error", "No se pudo guardar el ejercicio");
    }
  };

  const handleDelete = (exercise: Exercise) => {
    Alert.alert(
      "Confirmar eliminación",
      `¿Estás seguro de que quieres eliminar el ejercicio "${exercise.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteExercise(exercise.id!);
              Alert.alert("Éxito", "Ejercicio eliminado correctamente");
              loadExercises();
            } catch (error) {
              console.error("Error al eliminar ejercicio:", error);
              Alert.alert("Error", "No se pudo eliminar el ejercicio");
            }
          },
        },
      ]
    );
  };

  const filteredExercises = exercises.filter((exercise) => {
    const matchesSearch = exercise.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesMuscleGroup =
      selectedMuscleGroup === "" ||
      exercise.muscle_group === selectedMuscleGroup;
    return matchesSearch && matchesMuscleGroup;
  });

  const renderExercise = ({ item }: { item: Exercise }) => (
    <View style={styles.exerciseCard}>
      <View style={styles.exerciseHeader}>
        <Text style={styles.exerciseName}>{item.name}</Text>
        <View style={styles.exerciseActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => openModal(item)}
          >
            <Ionicons name="pencil" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDelete(item)}
          >
            <Ionicons name="trash" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.muscleGroup}>{item.muscle_group}</Text>
      {item.description && (
        <Text style={styles.description}>{item.description}</Text>
      )}
    </View>
  );

  const renderMuscleGroupFilter = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filterContainer}
      contentContainerStyle={styles.filterContent}
    >
      <TouchableOpacity
        style={[
          styles.filterChip,
          selectedMuscleGroup === "" && styles.filterChipActive,
        ]}
        onPress={() => setSelectedMuscleGroup("")}
      >
        <Text
          style={[
            styles.filterChipText,
            selectedMuscleGroup === "" && styles.filterChipTextActive,
          ]}
        >
          Todos
        </Text>
      </TouchableOpacity>
      {MUSCLE_GROUPS.map((group) => (
        <TouchableOpacity
          key={group}
          style={[
            styles.filterChip,
            selectedMuscleGroup === group && styles.filterChipActive,
          ]}
          onPress={() => setSelectedMuscleGroup(group)}
        >
          <Text
            style={[
              styles.filterChipText,
              selectedMuscleGroup === group && styles.filterChipTextActive,
            ]}
          >
            {group}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      {/* Barra de búsqueda */}
      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color="#8E8E93"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar ejercicios..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#8E8E93"
        />
      </View>

      {/* Filtros por grupo muscular */}
      {renderMuscleGroupFilter()}

      {/* Lista de ejercicios */}
      <FlatList
        data={filteredExercises}
        keyExtractor={(item) => item.id!.toString()}
        renderItem={renderExercise}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="fitness-outline" size={64} color="#C7C7CC" />
            <Text style={styles.emptyText}>No hay ejercicios</Text>
            <Text style={styles.emptySubtext}>
              Toca el botón + para crear tu primer ejercicio
            </Text>
          </View>
        }
      />

      {/* Botón flotante para agregar */}
      <TouchableOpacity style={styles.fab} onPress={() => openModal()}>
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>

      {/* Modal para crear/editar ejercicio */}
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
            <Text style={styles.modalTitle}>
              {editingExercise ? "Editar Ejercicio" : "Nuevo Ejercicio"}
            </Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.modalSaveButton}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Nombre del ejercicio</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) =>
                  setFormData({ ...formData, name: text })
                }
                placeholder="Ej: Press de banca"
                autoFocus
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Grupo muscular</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.muscleGroupContainer}
              >
                {MUSCLE_GROUPS.map((group) => (
                  <TouchableOpacity
                    key={group}
                    style={[
                      styles.muscleGroupChip,
                      formData.muscle_group === group &&
                        styles.muscleGroupChipActive,
                    ]}
                    onPress={() =>
                      setFormData({ ...formData, muscle_group: group })
                    }
                  >
                    <Text
                      style={[
                        styles.muscleGroupChipText,
                        formData.muscle_group === group &&
                          styles.muscleGroupChipTextActive,
                      ]}
                    >
                      {group}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Descripción (opcional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) =>
                  setFormData({ ...formData, description: text })
                }
                placeholder="Descripción del ejercicio..."
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
  },
  filterContainer: {
    marginBottom: 8,
  },
  filterContent: {
    paddingHorizontal: 16,
  },
  filterChip: {
    backgroundColor: "white",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E5E5E7",
  },
  filterChipActive: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  filterChipText: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "white",
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  exerciseCard: {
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
  exerciseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    flex: 1,
  },
  exerciseActions: {
    flexDirection: "row",
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  muscleGroup: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500",
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: "#8E8E93",
    lineHeight: 20,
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
  muscleGroupContainer: {
    marginTop: 8,
  },
  muscleGroupChip: {
    backgroundColor: "white",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E5E5E7",
  },
  muscleGroupChipActive: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  muscleGroupChipText: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500",
  },
  muscleGroupChipTextActive: {
    color: "white",
  },
});
