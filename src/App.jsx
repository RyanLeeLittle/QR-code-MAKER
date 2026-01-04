import { useState } from 'react';
import QRCodeMaker from './components/QRCodeMaker';

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            QR 코드 제작 프로그램
          </h1>
          <p className="text-gray-600 mb-2">
            중앙 로고가 포함된 맞춤형 QR 코드를 쉽게 만들어보세요
          </p>
          <p className="text-sm text-gray-500 italic">
            by 이우준
          </p>
        </header>
        <QRCodeMaker />
      </div>
    </div>
  );
}

export default App;

