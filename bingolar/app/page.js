"use client"

import { Inter } from 'next/font/google'
import './globals.css'
import '../public/template/css/sb-admin-2.min.css'
import '../public/template/css/fontawesome-free/css/all.min.css'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './BingoTable.css';


const inter = Inter({ subsets: ['latin'] });

const getWebSocketUrl = () => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const hostname = window.location.hostname || 'localhost';

  return `${protocol}//${hostname}:8080`;
};

const readWebSocketMessage = (data) => {
  if (typeof data === 'string') {
    return Promise.resolve(data);
  }

  return data.text();
};

const toggleNumberCell = (value) => {
  if (value >= 1 && value <= 75) {
    const cell = document.getElementById(`cell-${value}`);
    if (cell) {
      if (cell.classList.contains('highlight')) {
        cell.classList.remove('highlight');
      } else {
        cell.classList.add('highlight');
      }
    }
  }
};

const resetNumberCells = () => {
  for (let i = 1; i <= 75; i++) {
    const cell = document.getElementById(`cell-${i}`);
    if (cell) {
      cell.classList.remove('highlight');
    }
  }
};

const AUTO_FIT_LINE_HEIGHT = 1.1;
const RECONNECT_DELAY_MS = 1500;
const PING_INTERVAL_MS = 3000;
const PONG_TIMEOUT_MS = 7000;
const PING_MESSAGE = 'client:ping';
const PONG_MESSAGE = 'server:pong';
const TOP_BOX_HEIGHT = '300px';

const getTipoParts = (value) => {
  const marker = '\nRODADA: ';
  const markerIndex = value.indexOf(marker);

  if (markerIndex === -1) {
    return {
      tipo: value,
      rodada: '',
    };
  }

  return {
    tipo: value.slice(0, markerIndex),
    rodada: value.slice(markerIndex + 1),
  };
};

const AutoFitBox = ({ value, style, minFontSize = 22, maxFontSize = 96, showSeparator = false }) => {
  const boxRef = useRef(null);
  const measureRef = useRef(null);
  const [fontSize, setFontSize] = useState(maxFontSize);
  const tipoParts = getTipoParts(value);
  const hasSeparator = showSeparator && tipoParts.rodada;

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) {
      return undefined;
    }

    const fitText = () => {
      const computed = window.getComputedStyle(box);
      const availableWidth = Math.max(
        0,
        box.clientWidth -
          parseFloat(computed.paddingLeft || 0) -
          parseFloat(computed.paddingRight || 0)
      );
      const availableHeight = Math.max(
        0,
        box.clientHeight -
          parseFloat(computed.paddingTop || 0) -
          parseFloat(computed.paddingBottom || 0) -
          (hasSeparator ? 27 : 0)
      );

      measure.textContent = hasSeparator
        ? `${tipoParts.tipo}\n${tipoParts.rodada}`
        : value || ' ';
      measure.style.width = `${availableWidth}px`;
      measure.style.fontFamily = computed.fontFamily;
      measure.style.fontWeight = computed.fontWeight;
      measure.style.letterSpacing = computed.letterSpacing;
      measure.style.lineHeight = `${AUTO_FIT_LINE_HEIGHT}`;

      let low = minFontSize;
      let high = maxFontSize;
      let best = minFontSize;

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        measure.style.fontSize = `${mid}px`;

        const fits =
          measure.scrollHeight <= availableHeight + 1 &&
          measure.scrollWidth <= availableWidth + 1;

        if (fits) {
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      setFontSize(best);
    };

    const frame = requestAnimationFrame(fitText);
    window.addEventListener('resize', fitText);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fitText);
    };
  }, [value, minFontSize, maxFontSize, hasSeparator, tipoParts.rodada, tipoParts.tipo]);

  return (
    <div
      ref={boxRef}
      style={{
        ...style,
        alignItems: 'center',
        display: 'flex',
        justifyContent: 'center',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        style={{
          fontSize: `${fontSize}px`,
          lineHeight: AUTO_FIT_LINE_HEIGHT,
          overflowWrap: 'break-word',
          textAlign: 'center',
          whiteSpace: 'pre-wrap',
          width: '100%',
          wordBreak: 'break-word',
        }}
      >
        {hasSeparator ? (
          <>
            <div>{tipoParts.tipo}</div>
            <div
              style={{
                borderTop: '4px solid #000',
                margin: '12px 0',
                width: '100%',
              }}
            />
            <div>{tipoParts.rodada}</div>
          </>
        ) : (
          value
        )}
      </div>
      <div
        ref={measureRef}
        aria-hidden="true"
        style={{
          boxSizing: 'border-box',
          left: '-9999px',
          overflowWrap: 'break-word',
          pointerEvents: 'none',
          position: 'absolute',
          top: '-9999px',
          visibility: 'hidden',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      />
    </div>
  );
};

const Home = () => {
  const [textareaTipo, setTextareaTipo] = useState('QUINA HORIZONTAL\n OU\n VERTICAL');
  const [textareaPremio, setTextareaPremio] = useState('PRÊMIO\nR$');
  const [textareaNum, setTextareaNum] = useState('');
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [sponsorsVisible, setSponsorsVisible] = useState(false);
  const videoRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);
  const lastPongRef = useRef(0);
  const reconnectTimeoutRef = useRef(null);
  const shouldReconnectRef = useRef(true);
  const wsRef = useRef(null);
  useEffect(() => {
    const connect = () => {
      if (
        wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return; // Já existe uma conexão WebSocket ativa
      }

      const ws = new WebSocket(getWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        lastPongRef.current = Date.now();
        console.log('socket aberto');
      };

      ws.onmessage = (event) => {
        readWebSocketMessage(event.data).then(text => {
          // Aqui você pode fazer o que for necessário com o texto recebido
          if (text === PONG_MESSAGE) {
            lastPongRef.current = Date.now();
            return;
          }

          console.log('Received message:', text);

          if (text === 'sponsors:toggle') {
            setSponsorsVisible((currentValue) => !currentValue);
          }
          else if (text === 'reset') {
            resetNumberCells();
            setTextareaNum('');
          }
          else {
            const firstChar = text;

            if (firstChar.charAt(0) === '!') {
              let remainingText = firstChar.slice(1); // Remove o primeiro caractere
              setTextareaTipo(remainingText);
            } else if (firstChar.charAt(0) === '$') {
              let remainingText = firstChar.slice(1); // Remove o primeiro caractere
              setTextareaPremio(remainingText);
            } else {
              setTextareaNum(text);
              if (text >= 1 && text <= 75) {
                setSelectedNumber(text);
                toggleNumberCell(text);
              }
            }
          }
        }).catch(error => {
          console.error('Error converting Blob to text:', error);
        });
      };

      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = setInterval(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          return;
        }

        if (Date.now() - lastPongRef.current > PONG_TIMEOUT_MS) {
          ws.close();
          return;
        }

        ws.send(PING_MESSAGE);
      }, PING_INTERVAL_MS);

      ws.onclose = () => {
        clearInterval(heartbeatIntervalRef.current);

        if (wsRef.current === ws) {
          wsRef.current = null;
        }

        if (!shouldReconnectRef.current) {
          return;
        }

        reconnectTimeoutRef.current = setTimeout(connect, RECONNECT_DELAY_MS);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        ws.close();
      };
    };

    shouldReconnectRef.current = true;
    connect();

    return () => {
      shouldReconnectRef.current = false;
      clearInterval(heartbeatIntervalRef.current);
      clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (sponsorsVisible) {
      video.muted = false;
      video.play().catch((error) => {
        console.error('Erro ao reproduzir patrocinadores:', error);
        video.muted = true;
        video.play().catch((mutedError) => {
          console.error('Erro ao reproduzir patrocinadores sem audio:', mutedError);
        });
      });
    } else {
      video.pause();
    }
  }, [sponsorsVisible]);

  const handleChangeColor = (value) => {
    if (value >= 1 && value <= 75) {
      setSelectedNumber(value);
      toggleNumberCell(value);
    }
  };

  const rows = [];

  // Loop para gerar as células de cada linha
  for (let row = 0; row < 5; row++) {
    const cells = [];
    for (let i = row * 15; i < (row + 1) * 15; i++) {
      cells.push(
        <td key={i} id={`cell-${i + 1}`}>
          {i + 1}
        </td>
      );
    }

    const rowClass = row % 2 === 0 ? 'blue-row' : 'light-blue-row';

    rows.push(
      <tr key={row} className={rowClass}>
        <th scope="row" className='table-title'>{["B", "I", "N", "G", "O"][row]}</th>
        {cells}
      </tr>
    );
  }

  const handleChangeNum = (event) => {
    const value = event.target.value;
    if (value === '' || (value >= 1 && value <= 75)) {
      setTextareaNum(value);
    } else if (value > 75) {

    } else if (value < 1) {

    }

  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      const value = parseInt(textareaNum, 10);
      if (value >= 1 && value <= 75) {
        setSelectedNumber(value);
        const cell = document.getElementById(`cell-${value}`);
        if (cell) {
          if (cell.classList.contains('highlight')) {
            cell.classList.remove('highlight');
          }
          else {
            cell.classList.add('highlight');
          }
        }
      }
    }
    else {
      if (event.key === 'Backspace') {
        setTextareaNum('');
      }
    }
  };
  const handleReset = () => {
    resetNumberCells();
    setTextareaNum('');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 20px)', margin: '10px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', flex: '0 0 auto', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch', gap: '10px' }}>
        <AutoFitBox
          value={textareaTipo} // Valor do textarea definido pelo estado
          showSeparator
          style={{
            height: TOP_BOX_HEIGHT,
            padding: '12px',
            fontFamily: 'Open Sans, sans-serif', // Fonte Open Sans
            fontWeight: 'bold', // Negrito
            color: '#000', // Cor do texto preto
            textAlign: 'center',
            backgroundColor: '#E2E2E2', // Cor de fundo
            border: '2px solid #000', // Borda preta 2px sólida
            width: '100%',
            borderRadius: '4px',
            boxSizing: 'border-box',
          }}
        />

        <input
          type="number"
          value={textareaNum} // Valor do input definido pelo estado
          onChange={handleChangeNum} // Função para lidar com mudanças no conteúdo
          onKeyDown={handleKeyDown}
          id="num"
          style={{
            padding: '10px',
            height: TOP_BOX_HEIGHT,
            fontSize: '220px', // Tamanho da fonte
            fontFamily: 'Open Sans, sans-serif', // Fonte Open Sans
            fontWeight: 'bold', // Negrito
            lineHeight: 1,
            color: '#000', // Cor do texto preto
            textAlign: 'center',
            outline: 'none',
            maxWidth: '400px',
            backgroundColor: '#FFFFFF', // Cor de fundo
            border: '1px solid #FFFFFF', // Borda branca 1px sólida
            borderRadius: '4px',
            boxSizing: 'border-box',
            MozAppearance: 'textfield',
            resize: 'vertical',
            caretColor: 'transparent' // Define a cor do cursor como transparente

          }}
        />

        <AutoFitBox
          value={textareaPremio} // Valor do textarea definido pelo estado
          style={{
            height: TOP_BOX_HEIGHT,
            padding: '12px',
            fontFamily: 'Open Sans, sans-serif', // Fonte Open Sans
            fontWeight: 'bold', // Negrito
            color: '#000', // Cor do texto preto
            textAlign: 'center',
            justifyContent: 'center',
            backgroundColor: '#E2E2E2', // Cor de fundo
            border: '2px solid #000', // Borda preta 2px sólida
            width: '100%',
            borderRadius: '4px',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <div style={{ flex: '1 1 auto', marginTop: '20px', minHeight: 0 }}>
        <table className="table table-bordered">
          <tbody>
            {rows}
          </tbody>
        </table>
      </div>

      <div
        aria-hidden={!sponsorsVisible}
        style={{
          backgroundColor: '#000',
          inset: 0,
          opacity: sponsorsVisible ? 1 : 0,
          pointerEvents: 'none',
          position: 'fixed',
          transition: 'opacity 450ms ease',
          zIndex: 1000,
        }}
      >
        <video
          ref={videoRef}
          src="/api/patrocinadores"
          loop
          playsInline
          preload="auto"
          style={{
            backgroundColor: '#000',
            height: '100%',
            objectFit: 'contain',
            width: '100%',
          }}
        />
      </div>

    </div>
  );
};

export default Home;
