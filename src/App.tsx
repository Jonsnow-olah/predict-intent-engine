import { WalletProvider } from './components/WalletProvider';
import { ChatInterface } from './components/ChatInterface';

function App() {
  return (
    <WalletProvider>
      <ChatInterface />
    </WalletProvider>
  );
}

export default App;
