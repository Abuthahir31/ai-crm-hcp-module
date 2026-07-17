import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatState {
  messages: ChatMessage[];
  sessionId: string;
  loading: boolean;
  error: string | null;
  sentiment_score: number | null;
  key_topics: string[];
  action_items: string[];
  follow_up_date: string | null;
}

const initialState: ChatState = {
  messages: [],
  sessionId: `session_${Date.now()}`,
  loading: false,
  error: null,
  sentiment_score: null,
  key_topics: [],
  action_items: [],
  follow_up_date: null,
};

export const sendChatMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ message, hcpId }: { message: string; hcpId?: number }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as any;
      const sessionId = state.chat.sessionId;
      
      const response = await axios.post('http://localhost:8000/api/interactions/chat', {
        message,
        session_id: sessionId,
        hcp_id: hcpId || null,
      });
      
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to send message');
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    clearChat: (state) => {
      state.messages = [];
      state.sessionId = `session_${Date.now()}`;
      state.sentiment_score = null;
      state.key_topics = [];
      state.action_items = [];
      state.follow_up_date = null;
      state.error = null;
    },
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder      .addCase(sendChatMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({ role: 'user', content: action.payload.response });
        state.sentiment_score = action.payload.sentiment_score || null;
        state.key_topics = action.payload.key_topics || [];
        state.action_items = action.payload.action_items || [];
        state.follow_up_date = action.payload.follow_up_date || null;
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearChat, addMessage } = chatSlice.actions;
export default chatSlice.reducer;