import AppRoutes from "./routes";
import ChatbotWidget from "./modules/chatbot/components/ChatbotWidget";

function App() {
  return (
    <>
      <AppRoutes />
      <ChatbotWidget />
    </>
  );
}

export default App;