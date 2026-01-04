import { useState, useRef } from 'react';
import QRCode from 'qrcode';
import JSZip from 'jszip';

const QRCodeMaker = () => {
  const [qrItems, setQrItems] = useState([{ id: 1, url: '', name: '' }]);
  const [centerImage, setCenterImage] = useState(null);
  const [centerImagePreview, setCenterImagePreview] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQRCodes, setGeneratedQRCodes] = useState([]);
  const fileInputRef = useRef(null);

  // 이미지 파일 선택 핸들러
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCenterImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setCenterImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // QR 아이템 추가
  const addQRItem = () => {
    if (qrItems.length < 10) {
      setQrItems([...qrItems, { id: Date.now(), url: '', name: '' }]);
    }
  };

  // QR 아이템 삭제
  const removeQRItem = (id) => {
    if (qrItems.length > 1) {
      setQrItems(qrItems.filter(item => item.id !== id));
    }
  };

  // QR 아이템 업데이트
  const updateQRItem = (id, field, value) => {
    setQrItems(qrItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  // QR 코드 생성 (중앙 이미지 포함)
  const generateQRWithImage = async (url) => {
    // 먼저 QR 코드 생성
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, url, {
      width: 800,
      margin: 2,
      errorCorrectionLevel: 'H', // 높은 오류 수정 레벨 (중앙에 이미지를 넣어도 읽힐 수 있도록)
    });

    // 최종 캔버스 생성
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = 800;
    finalCanvas.height = 800;
    const ctx = finalCanvas.getContext('2d');

    // QR 코드 그리기
    ctx.drawImage(qrCanvas, 0, 0);

    // 중앙 이미지가 있으면 추가
    if (centerImagePreview) {
      const img = new Image();
      img.src = centerImagePreview;
      
      await new Promise((resolve) => {
        img.onload = () => {
          const imageSize = 160; // 중앙 이미지 크기
          const x = (finalCanvas.width - imageSize) / 2;
          const y = (finalCanvas.height - imageSize) / 2;
          
          // 하얀 배경 그리기 (패딩 포함)
          const padding = 10;
          ctx.fillStyle = 'white';
          ctx.fillRect(x - padding, y - padding, imageSize + padding * 2, imageSize + padding * 2);
          
          // 이미지 그리기
          ctx.drawImage(img, x, y, imageSize, imageSize);
          resolve();
        };
      });
    }

    return finalCanvas;
  };

  // 모든 QR 코드 생성
  const generateAllQRCodes = async () => {
    // 유효성 검사
    const validItems = qrItems.filter(item => item.url.trim() !== '');
    if (validItems.length === 0) {
      alert('최소 1개 이상의 URL을 입력해주세요.');
      return;
    }

    setIsGenerating(true);

    try {
      const generated = [];

      for (let i = 0; i < validItems.length; i++) {
        const item = validItems[i];
        const canvas = await generateQRWithImage(item.url);
        
        // 캔버스를 데이터 URL로 변환
        const dataUrl = canvas.toDataURL('image/png');
        
        const fileName = item.name.trim() !== '' 
          ? `${item.name}.png` 
          : `QR_코드_${i + 1}.png`;
        
        generated.push({
          id: item.id,
          url: item.url,
          name: fileName,
          dataUrl: dataUrl,
          canvas: canvas
        });
      }

      setGeneratedQRCodes(generated);
      alert(`${validItems.length}개의 QR 코드가 생성되었습니다!`);
    } catch (error) {
      console.error('QR 코드 생성 중 오류:', error);
      alert('QR 코드 생성 중 오류가 발생했습니다.');
    } finally {
      setIsGenerating(false);
    }
  };

  // 개별 QR 코드 다운로드
  const downloadSingleQR = (qrCode) => {
    const link = document.createElement('a');
    link.href = qrCode.dataUrl;
    link.download = qrCode.name;
    link.click();
  };

  // 모든 QR 코드 ZIP 다운로드
  const downloadAllQRCodes = async () => {
    if (generatedQRCodes.length === 0) {
      alert('생성된 QR 코드가 없습니다.');
      return;
    }

    try {
      const zip = new JSZip();

      for (const qrCode of generatedQRCodes) {
        // 데이터 URL을 Blob으로 변환
        const response = await fetch(qrCode.dataUrl);
        const blob = await response.blob();
        zip.file(qrCode.name, blob);
      }

      // ZIP 파일 생성 및 다운로드
      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = 'QR_코드_모음.zip';
      link.click();
      URL.revokeObjectURL(link.href);

      alert('모든 QR 코드가 ZIP 파일로 다운로드되었습니다!');
    } catch (error) {
      console.error('ZIP 다운로드 중 오류:', error);
      alert('ZIP 다운로드 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl p-8">
      {/* 중앙 이미지 업로드 섹션 */}
      <div className="mb-8 p-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border-2 border-purple-200">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center">
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          중앙 로고 이미지
        </h2>
        <div className="flex items-center gap-4">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current.click()}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors shadow-md font-medium"
          >
            이미지 선택
          </button>
          {centerImagePreview && (
            <div className="flex items-center gap-4">
              <img 
                src={centerImagePreview} 
                alt="미리보기" 
                className="w-16 h-16 object-cover rounded-lg border-2 border-white shadow-md"
              />
              <span className="text-green-600 font-medium">✓ 이미지 선택됨</span>
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600 mt-3">
          * QR 코드 중앙에 표시될 로고 이미지를 선택하세요 (선택사항)
        </p>
      </div>

      {/* URL 입력 섹션 */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center">
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
          URL 입력 ({qrItems.length}/10)
        </h2>
        
        <div className="space-y-3">
          {qrItems.map((item, index) => (
            <div key={item.id} className="flex gap-3 items-start p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 transition-colors">
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  placeholder={`URL ${index + 1} (예: https://example.com)`}
                  value={item.url}
                  onChange={(e) => updateQRItem(item.id, 'url', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                <input
                  type="text"
                  placeholder={`파일명 (예: 회사로고) - 선택사항`}
                  value={item.name}
                  onChange={(e) => updateQRItem(item.id, 'name', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                />
              </div>
              {qrItems.length > 1 && (
                <button
                  onClick={() => removeQRItem(item.id)}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors shadow-md font-medium"
                  title="삭제"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* 추가 버튼 */}
        {qrItems.length < 10 && (
          <button
            onClick={addQRItem}
            className="mt-4 w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-md font-medium flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            추가 ({qrItems.length}/10)
          </button>
        )}
      </div>

      {/* 생성 버튼 */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <button
          onClick={generateAllQRCodes}
          disabled={isGenerating}
          className={`w-full px-8 py-4 text-white text-lg font-bold rounded-xl shadow-lg transition-all transform hover:scale-105 flex items-center justify-center gap-3 ${
            isGenerating 
              ? 'bg-gray-400 cursor-not-allowed' 
              : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700'
          }`}
        >
          {isGenerating ? (
            <>
              <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              생성 중...
            </>
          ) : (
            <>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              QR 코드 생성
            </>
          )}
        </button>
        <p className="text-center text-sm text-gray-600 mt-4">
          * 생성된 QR 코드를 화면에서 확인하고 다운로드할 수 있습니다
        </p>
      </div>

      {/* 생성된 QR 코드 미리보기 섹션 */}
      {generatedQRCodes.length > 0 && (
        <div className="mt-8 pt-8 border-t-2 border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
              <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              생성된 QR 코드 ({generatedQRCodes.length}개)
            </h2>
            <button
              onClick={downloadAllQRCodes}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-md font-medium flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              전체 ZIP 다운로드
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {generatedQRCodes.map((qrCode, index) => (
              <div key={qrCode.id} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border-2 border-gray-200 hover:border-blue-400 transition-all shadow-md hover:shadow-xl">
                <div className="bg-white p-4 rounded-lg mb-4 flex items-center justify-center">
                  <img 
                    src={qrCode.dataUrl} 
                    alt={`QR Code ${index + 1}`}
                    className="w-full h-auto"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-800 truncate" title={qrCode.name}>
                    📄 {qrCode.name}
                  </p>
                  <p className="text-xs text-gray-600 truncate" title={qrCode.url}>
                    🔗 {qrCode.url}
                  </p>
                  <button
                    onClick={() => downloadSingleQR(qrCode)}
                    className="w-full mt-3 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors shadow-md font-medium flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    다운로드
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default QRCodeMaker;

