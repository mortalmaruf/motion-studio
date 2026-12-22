import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { ImagePage } from './pages/ImagePage';
import { MotionPage } from './pages/MotionPage';
import { VoicePage } from './pages/VoicePage';
import { VideoPage } from './pages/VideoPage';
import { AboutPage } from './pages/AboutPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="/image" element={<ImagePage />} />
          <Route path="/motion" element={<MotionPage />} />
          <Route path="/voice" element={<VoicePage />} />
          <Route path="/video" element={<VideoPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
