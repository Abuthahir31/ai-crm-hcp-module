import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Tabs,
  Tab,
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
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import ArticleIcon from '@mui/icons-material/Article';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';

import { fetchHCPs, selectHCP, clearSelectedHCP } from '../store/slices/hcpSlice';
import { createInteraction, fetchHCPInteractions } from '../store/slices/interactionSlice';
import { sendChatMessage, clearChat, addMessage } from '../store/slices/chatSlice';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`interaction-tabpanel-${index}`}
      aria-labelledby={`interaction-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const LogInteractionScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { hcps, selectedHCP, loading: hcpLoading } = useSelector((state: RootState) => state.hcp);
  const { interactions, loading: interactionLoading } = useSelector((state: RootState) => state.interaction);
  const { messages, loading: chatLoading, sentiment_score, key_topics, action_items, follow_up_date } = useSelector(
    (state: RootState) => state.chat
  );

  const [tabValue, setTabValue] = useState(0);
  const [formData, setFormData] = useState<{
    interaction_type: string;
    notes: string;
    follow_up_date: string | null;
  }>({
    interaction_type: 'meeting',
    notes: '',
    follow_up_date: null,
  });
  const [chatInput, setChatInput] = useState('');
  const [isChatMode, setIsChatMode] = useState(true);

  useEffect(() => {
    dispatch(fetchHCPs());
  }, [dispatch]);

  useEffect(() => {
    if (selectedHCP) {
      dispatch(fetchHCPInteractions(selectedHCP.id));
    }
  }, [selectedHCP, dispatch]);

  const handleHCPSelect = (hcpId: number) => {
    dispatch(selectHCP(hcpId));
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHCP) return;

    try {
      await dispatch(
        createInteraction({
          hcp_id: selectedHCP.id,
          interaction_type: formData.interaction_type as any,
          notes: formData.notes,
          sentiment_score: 0,
          key_topics: [],
          action_items: [],
          follow_up_date: formData.follow_up_date ?? undefined,
        })
      ).unwrap();

      setFormData({
        interaction_type: 'meeting',
        notes: '',
        follow_up_date: null,
      });

      // Refresh interactions
      dispatch(fetchHCPInteractions(selectedHCP.id));
    } catch (error) {
      console.error('Failed to create interaction:', error);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    dispatch(addMessage({ role: 'user', content: chatInput }));
    setChatInput('');

    try {
      await dispatch(
        sendChatMessage({
          message: chatInput,
          hcpId: selectedHCP?.id,
        })
      ).unwrap();
    } catch (error) {
      console.error('Failed to send chat message:', error);
    }
  };

  const toggleMode = () => {
    setIsChatMode(!isChatMode);
    if (!isChatMode) {
      dispatch(clearChat());
    }
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Log HCP Interaction
        </Typography>
        <Divider sx={{ mb: 3 }} />

        {/* HCP Selection */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Select Healthcare Professional
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Select HCP</InputLabel>
                <Select
                  value={selectedHCP?.id || ''}
                  onChange={(e) => handleHCPSelect(Number(e.target.value))}
                  label="Select HCP"
                  disabled={hcpLoading}
                >
                  {hcps.map((hcp) => (
                    <MenuItem key={hcp.id} value={hcp.id}>
                      {hcp.first_name} {hcp.last_name} - {hcp.specialty}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            {selectedHCP && (
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1">
                      {selectedHCP.first_name} {selectedHCP.last_name}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {selectedHCP.specialty} at {selectedHCP.hospital}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {selectedHCP.email} | {selectedHCP.phone}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            )}
          </Grid>
        </Box>

        {selectedHCP && (
          <>
            {/* Mode Toggle */}
            <Box sx={{ mb: 3 }}>
              <Button
                variant={isChatMode ? 'contained' : 'outlined'}
                startIcon={<ChatIcon />}
                onClick={toggleMode}
                sx={{ mr: 1 }}
              >
                Chat Mode
              </Button>
              <Button
                variant={!isChatMode ? 'contained' : 'outlined'}
                startIcon={<ArticleIcon />}
                onClick={toggleMode}
              >
                Form Mode
              </Button>
            </Box>

            {/* Tab Navigation */}
            <Tabs value={tabValue} onChange={handleTabChange} sx={{ mb: 2 }}>
              <Tab label="Log Interaction" />
              <Tab label="Interaction History" />
              <Tab label="AI Insights" />
            </Tabs>

            <TabPanel value={tabValue} index={0}>
              {isChatMode ? (
                // Chat Interface
                <Box>
                  <Paper variant="outlined" sx={{ p: 2, maxHeight: 400, overflowY: 'auto', mb: 2 }}>
                    {messages.length === 0 && (
                      <Typography color="textSecondary" align="center">
                        Start a conversation to log the interaction
                      </Typography>
                    )}
                    {messages.map((msg, idx) => (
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
                            p: 1,
                            maxWidth: '70%',
                            backgroundColor: msg.role === 'user' ? '#e3f2fd' : '#f5f5f5',
                          }}
                        >
                          <Typography variant="body2">{msg.content}</Typography>
                        </Paper>
                      </Box>
                    ))}
                    {chatLoading && (
                      <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
                        <CircularProgress size={24} />
                      </Box>
                    )}
                  </Paper>

                  <form onSubmit={handleChatSubmit}>
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          multiline
                          rows={3}
                          placeholder="Type your interaction notes here... (e.g., 'Met with Dr. Smith, discussed new treatment options')"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          disabled={chatLoading}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <Button
                          type="submit"
                          variant="contained"
                          disabled={!chatInput.trim() || chatLoading}
                          fullWidth
                        >
                          {chatLoading ? <CircularProgress size={24} /> : 'Send'}
                        </Button>
                      </Grid>
                    </Grid>
                  </form>

                  {/* AI Extracted Data */}
                  {(sentiment_score !== null || key_topics.length > 0 || action_items.length > 0) && (
                    <Box sx={{ mt: 2, p: 2, bgcolor: '#f0f7ff', borderRadius: 1 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        AI-Extracted Insights:
                      </Typography>
                      {sentiment_score !== null && (
                        <Typography variant="body2">
                          Sentiment Score: {sentiment_score.toFixed(2)}
                        </Typography>
                      )}
                      {key_topics.length > 0 && (
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="body2">Key Topics:</Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                            {key_topics.map((topic, idx) => (
                              <Chip key={idx} label={topic} size="small" />
                            ))}
                          </Box>
                        </Box>
                      )}
                      {action_items.length > 0 && (
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="body2">Action Items:</Typography>
                          <ul style={{ margin: '4px 0', paddingLeft: 20 }}>
                            {action_items.map((item, idx) => (
                              <li key={idx}>
                                <Typography variant="body2">{item}</Typography>
                              </li>
                            ))}
                          </ul>
                        </Box>
                      )}
                      {follow_up_date && (
                        <Typography variant="body2">
                          Follow-up Date: {dayjs(follow_up_date).format('MMM D, YYYY')}
                        </Typography>
                      )}
                    </Box>
                  )}
                </Box>
              ) : (
                // Form Interface
                <form onSubmit={handleFormSubmit}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <InputLabel>Interaction Type</InputLabel>
                        <Select
                          value={formData.interaction_type}
                          onChange={(e) =>
                            setFormData({ ...formData, interaction_type: e.target.value })
                          }
                          label="Interaction Type"
                        >
                          <MenuItem value="phone">Phone Call</MenuItem>
                          <MenuItem value="email">Email</MenuItem>
                          <MenuItem value="meeting">Meeting</MenuItem>
                          <MenuItem value="other">Other</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DatePicker
                          label="Follow-up Date"
                          value={formData.follow_up_date ? dayjs(formData.follow_up_date) : null}
                          onChange={(newValue) =>
                            setFormData({
                              ...formData,
                              follow_up_date: newValue ? newValue.format('YYYY-MM-DD') : null,
                            })
                          }
                          slotProps={{ textField: { fullWidth: true } }}
                        />
                      </LocalizationProvider>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        multiline
                        rows={6}
                        label="Interaction Notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Button
                        type="submit"
                        variant="contained"
                        fullWidth
                        disabled={interactionLoading}
                      >
                        {interactionLoading ? <CircularProgress size={24} /> : 'Log Interaction'}
                      </Button>
                    </Grid>
                  </Grid>
                </form>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              <Typography variant="h6" gutterBottom>
                Interaction History
              </Typography>
              {interactionLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
                  <CircularProgress />
                </Box>
              ) : interactions.length === 0 ? (
                <Typography color="textSecondary">No interactions logged yet.</Typography>
              ) : (
                <Box>
                  {interactions.map((interaction) => (
                    <Card key={interaction.id} sx={{ mb: 2 }}>
                      <CardContent>
                        <Grid container spacing={2}>
                          <Grid item xs={12} md={3}>
                            <Typography variant="subtitle2">Type</Typography>
                            <Typography variant="body2" color="textSecondary">
                              {interaction.interaction_type}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} md={3}>
                            <Typography variant="subtitle2">Date</Typography>
                            <Typography variant="body2" color="textSecondary">
                              {dayjs(interaction.created_at).format('MMM D, YYYY h:mm A')}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} md={6}>
                            <Typography variant="subtitle2">Notes</Typography>
                            <Typography variant="body2" color="textSecondary">
                              {interaction.notes || 'No notes'}
                            </Typography>
                          </Grid>
                        </Grid>
                        {interaction.action_items.length > 0 && (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="subtitle2">Action Items:</Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                              {interaction.action_items.map((item, idx) => (
                                <Chip key={idx} label={item} size="small" color="primary" />
                              ))}
                            </Box>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={2}>
              <Typography variant="h6" gutterBottom>
                AI-Powered Insights
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                  <Paper sx={{ p: 2, bgcolor: '#f0f7ff' }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Interaction Summary
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {interactions.length > 0
                        ? `Total interactions: ${interactions.length}`
                        : 'No interactions logged yet'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Paper sx={{ p: 2, bgcolor: '#f0f7ff' }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Sentiment Trends
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {interactions.some((i) => i.sentiment_score !== null)
                        ? `Average sentiment: ${(
                            interactions
                              .filter((i) => i.sentiment_score !== null)
                              .reduce((acc, i) => acc + i.sentiment_score!, 0) /
                            interactions.filter((i) => i.sentiment_score !== null).length
                          ).toFixed(2)}`
                        : 'No sentiment data available'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Paper sx={{ p: 2, bgcolor: '#f0f7ff' }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Action Items
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {interactions.some((i) => i.action_items.length > 0)
                        ? `Total action items: ${interactions.reduce(
                            (acc, i) => acc + i.action_items.length,
                            0
                          )}`
                        : 'No action items logged'}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </TabPanel>
          </>
        )}
      </Paper>
    </Container>
  );
};

export default LogInteractionScreen;