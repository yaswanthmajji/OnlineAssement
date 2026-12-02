import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../common/Navbar";

const CandidateLayout = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 text-slate-800 flex flex-col">
      <Navbar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
};

export default CandidateLayout;
