// app/ProfileScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button, Image, Alert, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { auth, db, storage } from "./firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export default function ProfileScreen() {
  const user = auth.currentUser;
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [loading, setLoading] = useState(false);

  const loadProfile = async () => {
    try {
      if (!user) return;
      const docRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(docRef);
      if (userDoc.exists()) {
        const data = userDoc.data();
        setName(data.name || "");
        setBio(data.bio || "");
        setPhotoURL(data.photoURL || "");
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const pickImage = async () => {
    try {
      if (!user) {
        Alert.alert("Error", "User not logged in.");
        return;
      }

      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Please allow photo access to upload.");
        return;
      }

      // Open image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      // Check for cancellation or invalid result
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const uri = result.assets[0].uri;
      if (!uri) {
        Alert.alert("Error", "Invalid image URI.");
        return;
      }

      setLoading(true);

      // Convert to blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // Create Firebase storage reference
      const imageRef = ref(storage, `profiles/${user.uid}/profile.jpg`);

      // Upload file
      await uploadBytes(imageRef, blob);

      // Get download URL
      const downloadURL = await getDownloadURL(imageRef);

      // Update Firestore
      await updateDoc(doc(db, "users", user.uid), { photoURL: downloadURL });
      setPhotoURL(downloadURL);

      Alert.alert("Success", "Profile picture updated!");
    } catch (error: any) {
      console.error("Upload error:", error);
      Alert.alert("Error uploading photo", error.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!user) return;
      await updateDoc(doc(db, "users", user.uid), { name, bio });
      Alert.alert("Profile Updated!");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: "bold", marginBottom: 10 }}>Profile</Text>

      {loading ? (
        <ActivityIndicator size="large" color="blue" />
      ) : (
        <Image
          source={{
            uri: photoURL || "https://i.ibb.co/2FsfXqM/default-avatar.png",
          }}
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            marginVertical: 10,
            alignSelf: "center",
          }}
        />
      )}

      <Button title="Upload / Change Photo" onPress={pickImage} />

      <TextInput
        placeholder="Name"
        value={name}
        onChangeText={setName}
        style={{ borderWidth: 1, padding: 8, marginVertical: 5 }}
      />
      <TextInput
        placeholder="Bio"
        value={bio}
        onChangeText={setBio}
        style={{ borderWidth: 1, padding: 8, marginVertical: 5 }}
      />

      <Button title="Save Profile Info" onPress={handleSave} />
    </View>
  );
}
