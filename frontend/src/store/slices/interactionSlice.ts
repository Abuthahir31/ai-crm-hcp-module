import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

interface Interaction {
  id: number;
  hcp_id: number;
  interaction_type: 'phone' | 'email' | 'meeting' | 'other';
  notes: string;
  sentiment_score: number;
  key_topics: string[];
  action_items: string[];
  follow_up_date?: string | null;
  created_at: string;
}

interface InteractionState {
  interactions: Interaction[];
  loading: boolean;
  error: string | null;
}

const initialState: InteractionState = {
  interactions: [],
  loading: false,
  error: null,
};

export const createInteraction = createAsyncThunk(
  'interaction/create',
  async (interactionData: Omit<Interaction, 'id' | 'created_at'>, { rejectWithValue }) => {
    try {
      const response = await axios.post('http://localhost:8000/api/interactions/', interactionData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to create interaction');
    }
  }
);

export const fetchHCPInteractions = createAsyncThunk(
  'interaction/fetchHCPInteractions',
  async (hcpId: number, { rejectWithValue }) => {
    try {
      const response = await axios.get(`http://localhost:8000/api/interactions/hcp/${hcpId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch interactions');
    }
  }
);

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    clearInteractions: (state) => {
      state.interactions = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createInteraction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createInteraction.fulfilled, (state, action) => {
        state.loading = false;
        state.interactions.push(action.payload);
      })
      .addCase(createInteraction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchHCPInteractions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHCPInteractions.fulfilled, (state, action) => {
        state.loading = false;
        state.interactions = action.payload;
      })
      .addCase(fetchHCPInteractions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearInteractions } = interactionSlice.actions;
export default interactionSlice.reducer;