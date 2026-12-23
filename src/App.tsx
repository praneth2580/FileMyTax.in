import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Journey from './journey/Journey';
import Finish from './pages/Finish';
import Home from './pages/Home';
import Meet from './pages/Meet';
import Papers from './pages/Papers';
import PayLess from './pages/PayLess';
import People from './pages/People';
import Summary from './pages/Summary';
import Words from './pages/Words';
import YourData from './pages/YourData';
import Planner from './plan/Planner';
import Shell from './ui/Shell';

const App = () => (
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Home />} />
        <Route path="new" element={<Meet />} />
        <Route path="return/:id?" element={<Journey />} />
        <Route path="finish" element={<Finish />} />
        <Route path="summary" element={<Summary />} />
        <Route path="pay-less" element={<PayLess />} />
        <Route path="plan/:step?" element={<Planner />} />
        <Route path="words" element={<Words />} />
        <Route path="papers" element={<Papers />} />
        <Route path="people" element={<People />} />
        <Route path="people/:id" element={<Meet />} />
        <Route path="data" element={<YourData />} />
        {/* Addresses from the first version */}
        <Route path="start-filing" element={<Navigate to="/return" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;
