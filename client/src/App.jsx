import React from "react";
import VacancyList from "./components/VacancyList";
import Chat from "./components/Chat";

function App() {
  return (
    <div className="container mt-4">
      <h1 className="text-center">CareerHub: Управление вакансиями</h1>
      <hr />
      <VacancyList />
      <Chat />
    </div>
  );
}

export default App;
