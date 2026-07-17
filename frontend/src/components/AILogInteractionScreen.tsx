import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Card,
  CardContent,
  IconButton,
  Autocomplete,
  Stack,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Tooltip,
  Fab,
  InputAdornment,
} from '@mui/material';
import { DatePicker, TimePicker } from '@mui/x-date-pickers';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import SendIcon from '@mui/icons-material/Send';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import SearchIcon from '@mui/icons-material/Search';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import MicIcon from '@mui/icons-material/Mic';
import AttachmentIcon from '@mui/icons-material/Attachment';
import AddIcon from '@mui/icons-material/Add';
import { createInteraction, fetchHCPInteractions } from '../store/slices/interactionSlice';
import { sendChatMessage, addMessage } from '../store/slices/chatSlice';
import { fetchHCPs, selectHCP } from '../store/slices/hcpSlice';
import axios from 'axios';

interface ExtractedData {
  hcp_name: string;
  interaction_type: string;
  date: string;
  time: string;
  attendees: string[];
  topics_discussed: string[];
  summary: string;
  sentiment_score: number;
  action_items: string[];
  materials_shared: string[];
  follow_up_date: string;
}

interface Attendee {
  name: string;
  type: 'hcp' | 'rep' | 'other';
  avatar?: string;
}

const AILogInteractionScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { hcps, selectedHCP } = useSelector((state: RootState) => state.hcp);
  const { messages, loading: chatLoading } = useSelector((state: RootState) => state.chat);

  // Form state
  const [formData, setFormData] = useState({
    hcp_name: '',
    interaction_type: 'meeting' as 'meeting' | 'phone' | 'email' | 'other',
    date: dayjs(),
    time: dayjs(),
    attendees: [] as Attendee[],
    topics: [] as string[],
    summary: '',
    materials: [] as string[],
    actionItems: [] as string[],
    followUpDate: null as dayjs.Dayjs | null,
  });

  // AI extracted data state
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isAutoFillEnabled, setIsAutoFillEnabled] = useState(true);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // UI state
  const [newTopic, setNewTopic] = useState('');
  const [newMaterial, setNewMaterial] = useState('');
  const [newActionItem, setNewActionItem] = useState('');
  const [searchHCP, setSearchHCP] = useState('');

  useEffect(() => {
    dispatch(fetchHCPs());
  }, [dispatch]);

  useEffect(() => {
    if (selectedHCP) {
      dispatch(fetchHCPInteractions(selectedHCP.id));
      setFormData(prev => ({
        ...prev,
        hcp_name: `${selectedHCP.first_name} ${selectedHCP.last_name}`
      }));
    }
  }, [selectedHCP, dispatch]);

  useEffect(() => {
    // Auto-scroll chat to bottom
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Auto-extract from chat input
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    dispatch(addMessage({ role: 'user', content: chatInput }));
    setIsExtracting(true);

    try {
      // Send to backend for AI extraction
       const response = await axios.post(
      'http://localhost:8000/api/interactions/extract',
      { text: chatInput },  // Changed from just passing chatInput
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
      const data = response.data;
      setExtractedData(data);

      // Auto-fill form with extracted data
      if (isAutoFillEnabled && data && !data.error) {
        const hcp = hcps.find(h => 
          data.hcp_name && 
          (h.first_name.toLowerCase().includes(data.hcp_name.split(' ')[0]?.toLowerCase() || '') ||
           h.last_name.toLowerCase().includes(data.hcp_name.split(' ')[-1]?.toLowerCase() || ''))
        );

        setFormData(prev => ({
          ...prev,
          hcp_name: data.hcp_name || prev.hcp_name,
          interaction_type: data.interaction_type as any || prev.interaction_type,
          date: data.date ? dayjs(data.date) : prev.date,
          time: data.time ? dayjs(`2024-01-01 ${data.time}`) : prev.time,
          topics: data.topics_discussed || prev.topics,
          summary: data.summary || prev.summary,
          materials: data.materials_shared || prev.materials,
          actionItems: data.action_items || prev.actionItems,
          followUpDate: data.follow_up_date ? dayjs(data.follow_up_date) : prev.followUpDate,
          attendees: data.attendees?.map((name: string) => ({
            name,
            type: name.toLowerCase().includes('dr') || name.toLowerCase().includes('prof') 
              ? 'hcp' 
              : name.toLowerCase().includes('rep') ? 'rep' : 'other'
          })) || prev.attendees,
        }));

        // Select HCP if found
        if (hcp) {
          dispatch(selectHCP(hcp.id));
        }
      }

      // Also send to chat for AI response
      await dispatch(sendChatMessage({
        message: chatInput,
        hcpId: selectedHCP?.id,
      })).unwrap();

    } catch (error) {
      console.error('Failed to extract data:', error);
    } finally {
      setIsExtracting(false);
      setChatInput('');
    }
  };

  const handleSaveInteraction = async () => {
    if (!selectedHCP) {
      alert('Please select an HCP first');
      return;
    }

    try {
      await dispatch(createInteraction({
        hcp_id: selectedHCP.id,
        interaction_type: formData.interaction_type,
        notes: formData.summary || chatInput,
        sentiment_score: extractedData?.sentiment_score || 0,
        key_topics: formData.topics,
        action_items: formData.actionItems,
        follow_up_date: formData.followUpDate?.format('YYYY-MM-DD') || null,
      })).unwrap();

      alert('✅ Interaction saved successfully!');
      dispatch(fetchHCPInteractions(selectedHCP.id));
    } catch (error) {
      console.error('Failed to save:', error);
      alert('❌ Failed to save interaction');
    }
  };

  // Render left panel - Structured Form
  const renderStructuredForm = () => (
    <Paper elevation={3} sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonAddIcon /> Interaction Details
      </Typography>
      <Divider sx={{ mb: 3 }} />

      {/* HCP Selection */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>HCP Name</Typography>
        <Autocomplete
          fullWidth
          options={hcps}
          getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
          renderInput={(params) => (
            <TextField 
              {...params} 
              placeholder="Search or select HCP..."
              InputProps={{
                ...params.InputProps,
                startAdornment: (
                  <>
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                    {params.InputProps.startAdornment}
                  </>
                ),
              }}
            />
          )}
          value={hcps.find(h => `${h.first_name} ${h.last_name}` === formData.hcp_name) || null}
          onChange={(_, value) => {
            if (value) {
              dispatch(selectHCP(value.id));
            }
          }}
          onInputChange={(_, value) => {
            setFormData(prev => ({ ...prev, hcp_name: value }));
          }}
        />
      </Box>

      {/* Interaction Type */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <FormControl fullWidth>
            <InputLabel>Interaction Type</InputLabel>
            <Select
              value={formData.interaction_type}
              onChange={(e) => setFormData({ ...formData, interaction_type: e.target.value as any })}
              label="Interaction Type"
            >
              <MenuItem value="meeting">Meeting</MenuItem>
              <MenuItem value="phone">Phone Call</MenuItem>
              <MenuItem value="email">Email</MenuItem>
              <MenuItem value="other">Other</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      {/* Date and Time */}
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <DatePicker
              label="Date"
              value={formData.date}
              onChange={(newValue) => setFormData({ ...formData, date: newValue || dayjs() })}
              slotProps={{ textField: { fullWidth: true } }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TimePicker
              label="Time"
              value={formData.time}
              onChange={(newValue) => setFormData({ ...formData, time: newValue || dayjs() })}
              slotProps={{ textField: { fullWidth: true } }}
            />
          </Grid>
        </Grid>
      </LocalizationProvider>

      {/* Attendees */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>Attendees</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          {formData.attendees.map((attendee, idx) => (
            <Chip
              key={idx}
              avatar={<Avatar sx={{ bgcolor: attendee.type === 'hcp' ? '#1976d2' : '#2e7d32' }}>
                {attendee.name[0]}
              </Avatar>}
              label={attendee.name}
              onDelete={() => setFormData(prev => ({
                ...prev,
                attendees: prev.attendees.filter((_, i) => i !== idx)
              }))}
            />
          ))}
        </Box>
        <TextField
          fullWidth
          size="small"
          placeholder="Enter names or search..."
          onKeyPress={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLInputElement).value) {
              const name = (e.target as HTMLInputElement).value;
              setFormData(prev => ({
                ...prev,
                attendees: [...prev.attendees, { 
                  name, 
                  type: name.toLowerCase().includes('dr') ? 'hcp' : 'other' 
                }]
              }));
              (e.target as HTMLInputElement).value = '';
            }
          }}
        />
      </Box>

      {/* Topics Discussed */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>Topics Discussed</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          {formData.topics.map((topic, idx) => (
            <Chip
              key={idx}
              label={topic}
              onDelete={() => setFormData(prev => ({
                ...prev,
                topics: prev.topics.filter((_, i) => i !== idx)
              }))}
            />
          ))}
        </Box>
        <TextField
          fullWidth
          size="small"
          placeholder="Enter key discussion points..."
          value={newTopic}
          onChange={(e) => setNewTopic(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && newTopic.trim()) {
              setFormData(prev => ({ ...prev, topics: [...prev.topics, newTopic.trim()] }));
              setNewTopic('');
            }
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => {
                  if (newTopic.trim()) {
                    setFormData(prev => ({ ...prev, topics: [...prev.topics, newTopic.trim()] }));
                    setNewTopic('');
                  }
                }}>
                  <AddIcon />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Box>

      {/* Summary */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Summary from Voice Note
          <Typography variant="caption" display="block" color="textSecondary">
            (Requires Consent)
          </Typography>
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={3}
          value={formData.summary}
          onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
          placeholder="Auto-generated summary from AI..."
        />
      </Box>

      {/* Materials Shared */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>Materials Shared / Samples Distributed</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          {formData.materials.map((material, idx) => (
            <Chip
              key={idx}
              label={material}
              onDelete={() => setFormData(prev => ({
                ...prev,
                materials: prev.materials.filter((_, i) => i !== idx)
              }))}
            />
          ))}
        </Box>
        <TextField
          fullWidth
          size="small"
          placeholder="Search/Add"
          value={newMaterial}
          onChange={(e) => setNewMaterial(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && newMaterial.trim()) {
              setFormData(prev => ({ ...prev, materials: [...prev.materials, newMaterial.trim()] }));
              setNewMaterial('');
            }
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => {
                  if (newMaterial.trim()) {
                    setFormData(prev => ({ ...prev, materials: [...prev.materials, newMaterial.trim()] }));
                    setNewMaterial('');
                  }
                }}>
                  <AddIcon />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Box>

      {/* Action Items */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>Action Items</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          {formData.actionItems.map((item, idx) => (
            <Chip
              key={idx}
              label={item}
              color="primary"
              variant="outlined"
              onDelete={() => setFormData(prev => ({
                ...prev,
                actionItems: prev.actionItems.filter((_, i) => i !== idx)
              }))}
            />
          ))}
        </Box>
        <TextField
          fullWidth
          size="small"
          placeholder="Add action item..."
          value={newActionItem}
          onChange={(e) => setNewActionItem(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && newActionItem.trim()) {
              setFormData(prev => ({ ...prev, actionItems: [...prev.actionItems, newActionItem.trim()] }));
              setNewActionItem('');
            }
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => {
                  if (newActionItem.trim()) {
                    setFormData(prev => ({ ...prev, actionItems: [...prev.actionItems, newActionItem.trim()] }));
                    setNewActionItem('');
                  }
                }}>
                  <AddIcon />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Box>

      {/* Follow Up Date */}
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Box sx={{ mb: 3 }}>
          <DatePicker
            label="Follow-up Date"
            value={formData.followUpDate}
            onChange={(newValue) => setFormData({ ...formData, followUpDate: newValue })}
            slotProps={{ textField: { fullWidth: true } }}
          />
        </Box>
      </LocalizationProvider>

      {/* Save Button */}
      <Button
        variant="contained"
        fullWidth
        size="large"
        onClick={handleSaveInteraction}
        disabled={!selectedHCP}
        sx={{ mt: 2 }}
      >
        Save Interaction
      </Button>
    </Paper>
  );

  // Render right panel - AI Chat Interface
  const renderAIChat = () => (
    <Paper elevation={3} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SmartToyIcon /> AI Assistant
        </Typography>
        <Box>
          <Tooltip title={isAutoFillEnabled ? "Auto-fill is ON" : "Auto-fill is OFF"}>
            <Chip
              label="Auto-Fill"
              color={isAutoFillEnabled ? "success" : "default"}
              onClick={() => setIsAutoFillEnabled(!isAutoFillEnabled)}
              size="small"
            />
          </Tooltip>
        </Box>
      </Box>
      <Divider sx={{ mb: 2 }} />

      {/* Chat Messages */}
      <Box
        ref={chatContainerRef}
        sx={{
          flex: 1,
          overflowY: 'auto',
          maxHeight: 500,
          mb: 2,
          p: 2,
          bgcolor: '#f8f9fa',
          borderRadius: 1,
          minHeight: 200,
        }}
      >
        {messages.length === 0 ? (
          <Typography color="textSecondary" align="center" sx={{ mt: 4 }}>
            Log interaction details here via chat
            <br />
            <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
              Example: "Met Dr. Smith, discussed product X efficiency, positive sentiment, shared brochures"
            </Typography>
          </Typography>
        ) : (
          messages.map((msg, idx) => (
            <Box
              key={idx}
              sx={{
                display: 'flex',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                mb: 1,
              }}
            >
              <Paper
                elevation={1}
                sx={{
                  p: 1.5,
                  maxWidth: '80%',
                  backgroundColor: msg.role === 'user' ? '#e3f2fd' : '#ffffff',
                  border: msg.role === 'assistant' ? '1px solid #e0e0e0' : 'none',
                }}
              >
                <Typography variant="body2">{msg.content}</Typography>
              </Paper>
            </Box>
          ))
        )}
        {isExtracting && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1 }}>
            <Paper elevation={1} sx={{ p: 1.5, bgcolor: '#f5f5f5' }}>
              <CircularProgress size={20} />
              <Typography variant="caption" sx={{ ml: 1 }}>Extracting data...</Typography>
            </Paper>
          </Box>
        )}
      </Box>

      {/* Chat Input */}
      <form onSubmit={handleChatSubmit}>
        <TextField
          fullWidth
          multiline
          rows={3}
          placeholder="Log interaction details here (e.g., &quot;Met Dr. Smith, discussed Prodo-X efficacy, positive sentiment, shared brochure&quot;) or ask for help."
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          disabled={chatLoading || isExtracting}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  type="submit"
                  color="primary"
                  disabled={!chatInput.trim() || chatLoading || isExtracting}
                >
                  <SendIcon />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </form>

      {/* AI Extraction Status */}
      {extractedData && (
        <Box sx={{ mt: 2, p: 2, bgcolor: '#e8f5e9', borderRadius: 1 }}>
          <Typography variant="caption" color="success.main" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            ✓ AI extracted details
            {isAutoFillEnabled && <Chip label="Auto-filled" size="small" color="success" />}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
            {extractedData.sentiment_score && (
              <Chip
                size="small"
                label={`Sentiment: ${extractedData.sentiment_score > 0 ? '😊' : '😐'} ${(extractedData.sentiment_score * 100).toFixed(0)}%`}
                color={extractedData.sentiment_score > 0 ? 'success' : 'default'}
              />
            )}
            {extractedData.topics_discussed?.map((topic, i) => (
              <Chip key={i} label={topic} size="small" variant="outlined" />
            ))}
          </Box>
        </Box>
      )}
    </Paper>
  );

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4, height: 'calc(100vh - 100px)' }}>
      <Typography variant="h4" gutterBottom sx={{ fontFamily: 'Inter' }}>
        Log HCP Interaction
      </Typography>

      <Grid container spacing={3} sx={{ height: 'calc(100% - 60px)' }}>
        {/* Left Panel - Structured Form */}
        <Grid item xs={12} md={6}>
          {renderStructuredForm()}
        </Grid>

        {/* Right Panel - AI Chat */}
        <Grid item xs={12} md={6}>
          {renderAIChat()}
        </Grid>
      </Grid>
    </Container>
  );
};

export default AILogInteractionScreen;