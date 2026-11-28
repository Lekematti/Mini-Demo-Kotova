import { useState } from "react";
import "./App.css";
import { demoShifts, demoSites, demoWorkers } from "./data/demoData";
import { WeekView } from "./components/WeekView";

function App() {
  const [shifts] = useState(demoShifts);

  return (
    <div className="app">
      <header className="app__header">
        <h1>Siivousvuorot</h1>
        <p>Demo: kuvitteellinen data, ei oikeita henkilötietoja.</p>
      </header>
      <main>
        <WeekView shifts={shifts} sites={demoSites} workers={demoWorkers} />
      </main>
    </div>
  );
}

export default App;
