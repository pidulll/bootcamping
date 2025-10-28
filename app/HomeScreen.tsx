// app/HomeScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  StyleSheet,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { auth, db } from "./firebaseConfig";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { signOut } from "firebase/auth";
import { useNavigation } from "@react-navigation/native";

export default function HomeScreen() {
  const navigation = useNavigation();
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [tasks, setTasks] = useState<any[]>([]);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const user = auth.currentUser;

  useEffect(() => {
    if (user) fetchTasks();
  }, [user]);

  const fetchTasks = async () => {
    try {
      if (!user) return;
      const q = query(collection(db, "tasks"), where("userId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      const list: any[] = [];
      querySnapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      list.sort((a, b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.());
      setTasks(list);
    } catch (error) {
      console.error("Error loading tasks:", error);
    }
  };

  const handleAddOrUpdateTask = async () => {
    try {
      if (!taskTitle.trim()) {
        Alert.alert("Error", "Please enter a task title.");
        return;
      }
      if (!user) {
        Alert.alert("Error", "User not logged in.");
        return;
      }

      if (editingTaskId) {
        const docRef = doc(db, "tasks", editingTaskId);
        await updateDoc(docRef, {
          title: taskTitle,
          description: taskDescription,
          dueDate: dueDate ? dueDate.toISOString() : null,
        });
        setEditingTaskId(null);
        Alert.alert("Success", "Task updated!");
      } else {
        await addDoc(collection(db, "tasks"), {
          title: taskTitle,
          description: taskDescription,
          dueDate: dueDate ? dueDate.toISOString() : null,
          completed: false,
          userId: user.uid,
          createdAt: new Date(),
        });
        Alert.alert("Success", "Task added!");
      }

      setTaskTitle("");
      setTaskDescription("");
      setDueDate(null);
      fetchTasks();
    } catch (error) {
      console.error("Error saving task:", error);
    }
  };

  const handleEdit = (item: any) => {
    setTaskTitle(item.title);
    setTaskDescription(item.description);
    setDueDate(item.dueDate ? new Date(item.dueDate) : null);
    setEditingTaskId(item.id);
  };

  const handleDelete = async (id: string) => {
    Alert.alert("Confirm Delete", "Are you sure you want to delete this task?", [
      { text: "Cancel" },
      {
        text: "Delete",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "tasks", id));
            fetchTasks();
            Alert.alert("Deleted", "Task removed!");
          } catch (error) {
            console.error("Error deleting task:", error);
          }
        },
      },
    ]);
  };

  const handleToggleComplete = async (id: string, currentStatus: boolean) => {
    try {
      const docRef = doc(db, "tasks", id);
      await updateDoc(docRef, { completed: !currentStatus });
      fetchTasks();
    } catch (error) {
      console.error("Error updating task status:", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigation.navigate("Login" as never);
  };

  const handleGoToProfile = () => {
    navigation.navigate("Profile" as never);
  };

  const onChangeDate = (event: any, selectedDate?: Date) => {
    setShowPicker(Platform.OS === "ios");
    if (selectedDate) setDueDate(selectedDate);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My To-Do List</Text>

      <TextInput
        placeholder="Task Title"
        value={taskTitle}
        onChangeText={setTaskTitle}
        style={styles.input}
      />

      <TextInput
        placeholder="Task Description"
        value={taskDescription}
        onChangeText={setTaskDescription}
        style={styles.input}
      />

      <TouchableOpacity onPress={() => setShowPicker(true)} style={styles.dateBtn}>
        <Text>
          {dueDate
            ? `Due Date: ${dueDate.toDateString()}`
            : "Set Due Date (Optional)"}
        </Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={dueDate || new Date()}
          mode="date"
          display="default"
          onChange={onChangeDate}
        />
      )}

      <Button
        title={editingTaskId ? "Update Task" : "Add Task"}
        onPress={handleAddOrUpdateTask}
      />

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.taskContainer}>
            <TouchableOpacity
              onPress={() => handleToggleComplete(item.id, item.completed)}
              style={[
                styles.checkbox,
                { backgroundColor: item.completed ? "#4CAF50" : "transparent" },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.taskTitle,
                  item.completed && { textDecorationLine: "line-through", color: "#777" },
                ]}
              >
                {item.title}
              </Text>
              {item.description ? (
                <Text
                  style={[
                    styles.taskDesc,
                    item.completed && { color: "#aaa" },
                  ]}
                >
                  {item.description}
                </Text>
              ) : null}
              {item.dueDate ? (
                <Text style={{ color: "#888" }}>
                  📅 {new Date(item.dueDate).toDateString()}
                </Text>
              ) : null}
            </View>

            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleEdit(item)}>
                <Text style={styles.edit}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <View style={{ marginTop: 20 }}>
        <Button title="Profile" color="#4CAF50" onPress={handleGoToProfile} />
        <View style={{ marginVertical: 5 }} />
        <Button title="Logout" color="gray" onPress={handleLogout} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  heading: { fontSize: 22, fontWeight: "bold", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    marginBottom: 5,
    borderRadius: 5,
  },
  dateBtn: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    marginBottom: 10,
    borderRadius: 5,
  },
  taskContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: "#ddd",
    paddingVertical: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderColor: "#4CAF50",
    borderRadius: 4,
    marginRight: 10,
  },
  taskTitle: { fontWeight: "bold" },
  taskDesc: { color: "#555" },
  actions: { flexDirection: "row", marginLeft: 10 },
  edit: { color: "blue", marginRight: 10 },
  delete: { color: "red" },
});
