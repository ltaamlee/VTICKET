import { apiRequest } from "../../../services/api";

export const chatbotService = {
  sendMessage: ({ message, sessionId, history }) =>
    apiRequest("/chatbot/message", {
      method: "POST",
      body: JSON.stringify({ message, sessionId, history }),
    }),

  getSessions: () => apiRequest("/chatbot/sessions"),

  getSessionDetail: (sessionId) => apiRequest(`/chatbot/sessions/${sessionId}`),

  createSupportTicket: (payload) =>
    apiRequest("/chatbot/support", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

