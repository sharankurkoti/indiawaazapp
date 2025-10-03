import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { connectSocket, getSocket } from '../services/socketService';

const BACKEND = 'http://localhost:4000'; // or http://<your-lan-ip>:4000

export default function ChatScreen({ route, navigation }) {
  const { user } = route.params;
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    // connect socket
    const socket = connectSocket(BACKEND, user.id);
    socketRef.current = socket;

    socket.on('private_message', (msg) => {
      // append incoming
      setMessages(prev => [...prev, msg]);
    });

    socket.on('message_ack', (ack) => {
      // optionally update UI
    });

    fetchUsers();
    return () => {
      socket && socket.disconnect();
    };
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch(`${BACKEND}/users`);
      const list = await res.json();
      // remove self
      setUsers(list.filter(u => u.id !== user.id));
    } catch (e) { console.warn(e); }
  }

  function convId(a,b){ return [a,b].sort().join(':'); }

  async function openChatWith(u) {
    setSelectedUser(u);
    const cid = convId(user.id, u.id);
    // ask server for history
    const s = socketRef.current;
    s.emit('get_messages', { convId: cid });
    s.once('messages', ({ messages }) => setMessages(messages));
  }

  function sendMessage() {
    if (!selectedUser || !message.trim()) return;
    const s = socketRef.current;
    const cid = convId(user.id, selectedUser.id);
    s.emit('private_message', { toUserId: selectedUser.id, text: message, convId: cid });
    // add local copy
    const localMsg = { id: `local-${Date.now()}`, convId: cid, from: user.id, to: selectedUser.id, text: message, ts: Date.now() };
    setMessages(prev => [...prev, localMsg]);
    setMessage('');
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS==='ios'?'padding':'height'}>
      <View style={styles.left}>
        <Text style={styles.heading}>Users</Text>
        <FlatList data={users} keyExtractor={i=>i.id} renderItem={({item})=>(
          <Button title={item.username} onPress={()=>openChatWith(item)} />
        )} />
      </View>

      <View style={styles.right}>
        {selectedUser ? (
          <>
            <Text style={styles.chatHeader}>Chat with {selectedUser.username}</Text>
            <FlatList style={styles.messages} data={messages} keyExtractor={m=>m.id} renderItem={({item})=>{
              const mine = item.from === user.id;
              return <View style={[styles.msgBubble, mine?styles.mine:styles.theirs]}><Text>{item.text}</Text></View>;
            }} />
            <View style={styles.composer}>
              <TextInput style={styles.input} value={message} onChangeText={setMessage} placeholder="Type..." />
              <Button title="Send" onPress={sendMessage} />
            </View>
          </>
        ) : <Text style={{padding:16}}>Select a user to start chat</Text>}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:{ flex:1, flexDirection:'row' },
  left:{ width:120, borderRightWidth:1, padding:8 },
  right:{ flex:1 },
  heading:{ fontWeight:'bold', marginBottom:8 },
  chatHeader:{ fontSize:16, padding:8, borderBottomWidth:1 },
  messages:{ flex:1, padding:8 },
  msgBubble:{ marginVertical:6, padding:10, borderRadius:8, maxWidth:'80%' },
  mine:{ backgroundColor:'#DCF8C6', alignSelf:'flex-end' },
  theirs:{ backgroundColor:'#FFF', alignSelf:'flex-start' },
  composer:{ flexDirection:'row', padding:8, borderTopWidth:1, alignItems:'center' },
  input:{ flex:1, borderWidth:1, padding:8, marginRight:8, borderRadius:6 }
});
