import React, { useState } from 'react';
import { View, TextInput, Button, StyleSheet, Text, Alert } from 'react-native';

const BACKEND = 'http://localhost:4000'; // for emulator or use LAN IP

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');

  async function register() {
    if (!username.trim()) return Alert.alert('Enter username');
    try {
      const res = await fetch(`${BACKEND}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      });
      if (!res.ok) {
        const err = await res.json();
        return Alert.alert('Error', err.error || 'Registration failed');
      }
      const user = await res.json();
      navigation.replace('Chat', { user });
    } catch (e) {
      Alert.alert('Network error', e.message);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>IndiaWaazApp — Login</Text>
      <TextInput value={username} onChangeText={setUsername} placeholder="Choose username" style={styles.input} />
      <Button title="Enter" onPress={register} />
    </View>
  );
}

const styles = StyleSheet.create({
  container:{ flex:1, justifyContent:'center', padding:16 },
  input:{ borderWidth:1, padding:8, marginVertical:12, borderRadius:6 },
  title:{ fontSize:20, marginBottom:12, textAlign:'center' }
});