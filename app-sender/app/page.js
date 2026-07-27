"use client";
import React, { useEffect, useRef, useState } from 'react';
import './globals.css';

const TIPO_OPTIONS = [
  'QUINA HORIZONTAL\nOU\nVERTICAL',
  'QUINA HORIZONTAL',
  'QUINA VERTICAL',
  'CARTELA CHEIA',
];

const getWebSocketUrl = () => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const hostname = window.location.hostname || 'localhost';

  return `${protocol}//${hostname}:8080`;
};

const RECONNECT_DELAY_MS = 1500;
const PING_INTERVAL_MS = 3000;
const PONG_TIMEOUT_MS = 7000;
const PING_MESSAGE = 'client:ping';
const PONG_MESSAGE = 'server:pong';

const readWebSocketMessage = (data) => {
  if (typeof data === 'string') {
    return Promise.resolve(data);
  }

  return data.text();
};

const App = () => {
  const [inputValue, setInputValue] = useState('');
  const [inputTipo, setInputTipo] = useState(TIPO_OPTIONS[0]);
  const [inputRodada, setInputRodada] = useState('');
  const [inputPremio, setInputPremio] = useState('PRÊMIO\nR$');
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const heartbeatIntervalRef = useRef(null);
  const lastPongRef = useRef(0);
  const reconnectTimeoutRef = useRef(null);
  const resetInputRef = useRef(null);
  const shouldReconnectRef = useRef(true);
  const wsRef = useRef(null);

  useEffect(() => {
    const connect = () => {
      if (
        wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      setConnectionStatus('connecting');

      const ws = new WebSocket(getWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        lastPongRef.current = Date.now();
        setConnectionStatus('connected');
      };

      ws.onmessage = (event) => {
        readWebSocketMessage(event.data).then((text) => {
          if (text === PONG_MESSAGE) {
            lastPongRef.current = Date.now();
          }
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

        setConnectionStatus('reconnecting');
        reconnectTimeoutRef.current = setTimeout(connect, RECONNECT_DELAY_MS);
      };

      ws.onerror = () => {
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
      }
    };
  }, []);

  useEffect(() => {
    if (isResetModalOpen && resetInputRef.current) {
      resetInputRef.current.focus();
    }

    if (!isResetModalOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsResetModalOpen(false);
        setResetError('');
        setResetPassword('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isResetModalOpen]);

  const isConnected = connectionStatus === 'connected';

  const sendMessage = (message) => {
    const ws = wsRef.current;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert('Controle desconectado. Aguarde reconectar e envie novamente.');
      return;
    }

    ws.send(message);
  };

  const getTipoTexto = () => {
    const rodada = inputRodada.trim();

    if (!rodada) {
      return inputTipo;
    }

    return `${inputTipo}\nRODADA: ${rodada}`;
  };

  const handleSend = () => {
    sendMessage(inputValue);
  };

  const handleSendTipo = () => {
    sendMessage(`!${getTipoTexto().toUpperCase()}`); // Adiciona o caractere ! no início da string
  };

  const handleSendPremio = () => {
    sendMessage(`$${inputPremio.toUpperCase()}`); // Adiciona o caractere $ no início da string
  };

  const handleToggleSponsors = () => {
    sendMessage('sponsors:toggle');
  };

  const closeResetModal = () => {
    setIsResetModalOpen(false);
    setResetError('');
    setResetPassword('');
  };

  const openResetModal = () => {
    setResetError('');
    setResetPassword('');
    setIsResetModalOpen(true);
  };

  const handleReset = (event) => {
    event.preventDefault();

    if (resetPassword === 'lar2024') {
      sendMessage('reset');
      closeResetModal();
      return;
    }

    setResetError('Senha incorreta.');
  };

  const handleChangeNum = (event) => {
    const value = event.target.value;
    if (value === '' || (value >= 1 && value <= 75)) {
      setInputValue(value);
    } else if (value > 75) {

    } else if (value < 1) {

    }

  };
  return (
    <div className="container">
      <h1>BINGO Controller</h1>
      <div className={`connection-status ${isConnected ? 'connected' : 'reconnecting'}`}>
        {isConnected ? 'CONECTADO' : 'RECONECTANDO...'}
      </div>
      <hr />
      <span>ENVIAR NÚMERO</span>
      <input
        type="number"
        min="1"
        max="75"
        value={inputValue}
        onChange={handleChangeNum}
      />
      <button onClick={handleSend} disabled={!isConnected}>Enviar</button>
      <hr />
      <span>AJUSTAR TIPO</span>
      <select
        className="uppercase-input"
        value={inputTipo}
        onChange={(e) => setInputTipo(e.target.value)}
      >
        {TIPO_OPTIONS.map((tipo) => (
          <option key={tipo} value={tipo}>
            {tipo.replace(/\n/g, ' ')}
          </option>
        ))}
      </select>
      <input
        className="uppercase-input"
        type="text"
        placeholder="RODADA"
        value={inputRodada}
        onChange={(e) => setInputRodada(e.target.value)}
      />
      <div className="uppercase-input tipo-preview">
        <span>{inputTipo}</span>
        {inputRodada.trim() && (
          <>
            <div className="tipo-preview-separator" />
            <span>RODADA: {inputRodada}</span>
          </>
        )}
      </div>
      <button onClick={handleSendTipo} disabled={!isConnected}>Enviar Tipo</button>
      <hr />
      <span>AJUSTAR PRÊMIO</span>
      <textarea
        className="uppercase-input"
        type="text"
        value={inputPremio}
        rows={4} // Número de linhas visíveis do textarea
        cols={30} // Número de colunas visíveis do textarea
        onChange={(e) => setInputPremio(e.target.value)}
      />
      <button onClick={handleSendPremio} disabled={!isConnected}>Enviar Prêmio</button>
      <hr />
      <button className="patrocinadores" onClick={handleToggleSponsors} disabled={!isConnected}>PATROCINADORES</button>
      <button className="limpar" onClick={openResetModal} disabled={!isConnected}>LIMPAR</button>
      {isResetModalOpen && (
        <div className="modal-backdrop" role="presentation" onClick={closeResetModal}>
          <form
            aria-labelledby="reset-modal-title"
            aria-modal="true"
            className="reset-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={handleReset}
            role="dialog"
          >
            <h2 id="reset-modal-title">Confirmar limpeza</h2>
            <p>Digite a senha para limpar a cartela.</p>
            <input
              ref={resetInputRef}
              type="password"
              value={resetPassword}
              onChange={(event) => {
                setResetPassword(event.target.value);
                setResetError('');
              }}
            />
            {resetError && <div className="modal-error">{resetError}</div>}
            <div className="modal-actions">
              <button type="button" className="modal-cancel" onClick={closeResetModal}>
                Cancelar
              </button>
              <button type="submit" className="limpar" disabled={!isConnected}>
                Limpar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default App;
