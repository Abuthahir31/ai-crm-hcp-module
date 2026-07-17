import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

interface HCP {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialty: string;
  hospital: string;
  address: string;
  created_at: string;
}

interface HCPState {
  hcps: HCP[];
  selectedHCP: HCP | null;
  loading: boolean;
  error: string | null;
}

const initialState: HCPState = {
  hcps: [],
  selectedHCP: null,
  loading: false,
  error: null,
};

// Async thunks
export const fetchHCPs = createAsyncThunk(
  'hcp/fetchHCPs',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('http://localhost:8000/api/interactions/hcps');
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to fetch HCPs');
    }
  }
);

export const createHCP = createAsyncThunk(
  'hcp/createHCP',
  async (hcpData: Omit<HCP, 'id' | 'created_at'>, { rejectWithValue }) => {
    try {
      const response = await axios.post('http://localhost:8000/api/interactions/hcps', hcpData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to create HCP');
    }
  }
);

const hcpSlice = createSlice({
  name: 'hcp',
  initialState,
  reducers: {
    selectHCP: (state, action: PayloadAction<number>) => {
      state.selectedHCP = state.hcps.find(hcp => hcp.id === action.payload) || null;
    },
    clearSelectedHCP: (state) => {
      state.selectedHCP = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.loading = false;
        state.hcps = action.payload;
      })
      .addCase(fetchHCPs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createHCP.fulfilled, (state, action) => {
        state.hcps.push(action.payload);
      });
  },
});

export const { selectHCP, clearSelectedHCP } = hcpSlice.actions;
export default hcpSlice.reducer;