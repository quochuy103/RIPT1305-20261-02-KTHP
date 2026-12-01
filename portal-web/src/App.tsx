import { Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { HomePage } from '@/pages/HomePage';
import { StudentsManagePage } from '@/pages/StudentsManagePage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/students" element={<StudentsManagePage />} />
      </Route>
    </Routes>
  );
}

export default App;
