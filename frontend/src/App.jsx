import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { AppProviders } from './app/providers';
import BackendConnectionNotice from './components/common/BackendConnectionNotice';

function App() {
  return (
    <AppProviders>
      <>
        <BackendConnectionNotice />
        <RouterProvider router={router} />
      </>
    </AppProviders>
  );
}

export default App;
