import React, { useState, useEffect, useRef } from "react";
import { Send, Mic, Trash, FileText, MessageCircle, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Plot from "react-plotly.js";

function ChatBot() {
  const [messages, setMessages] = useState([
    {
      user: false,
      text: "Welcome! 👋 You can chat about finances or upload your financial records for personalized insights.",
      isIntro: true,
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  useEffect(() => scrollToBottom(), [messages, isTyping]);

  // Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setIsRecording(false);
      sendMessage(transcript);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
    recognitionRef.current = recognition;
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) return;
    isRecording ? recognitionRef.current.stop() : recognitionRef.current.start();
    setIsRecording(!isRecording);
  };

  const sendMessage = async (msg = input) => {
    const trimmed = msg.trim();
    if (!trimmed) return;
    setMessages((p) => [...p, { user: true, text: trimmed }]);
    setInput("");
    setIsTyping(true);
    try {
      const endpoint = uploadedFile
        ? "http://127.0.0.1:8002/document/ask"
        : "http://127.0.0.1:8000/api/ask";

      const body = uploadedFile ? { question: trimmed, file_name: uploadedFile } : { question: trimmed };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      setIsTyping(false);

      setMessages((p) => [
        ...p,
        {
          user: false,
          text: data.answer || "No response received.",
          chart: data.simulation?.chart_json || null,
        },
      ]);
    } catch (err) {
      console.error(err);
      setIsTyping(false);
      setMessages((p) => [...p, { user: false, text: "⚠️ Something went wrong. Please try again." }]);
    }
  };

  const handleKeyPress = (e) => e.key === "Enter" && sendMessage();

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("http://127.0.0.1:8002/document/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) return alert(data.error);
      setUploadedFile(file.name);
      setMessages((p) => [
        ...p,
        { user: false, text: `✅ Document "${file.name}" uploaded successfully! You can now ask about it.` },
      ]);
    } catch {
      alert("Document upload failed.");
    }
  };

  const clearDocument = () => {
    setUploadedFile(null);
    setMessages((p) => [
      ...p,
      { user: false, text: "🗑️ Document cleared. You can continue with financial queries now." },
    ]);
  };

  const suggestions = [
    "How can I create a monthly savings plan?",
    "What’s the best way to reduce my expenses?",
    "Explain SIPs and mutual funds.",
    "How much emergency fund should I have?",
  ];

  // Render Plotly charts
  const renderChart = (chart) => {
    if (!chart) return null;
    const { data, layout } = chart;

    // Line chart
    if (data[0].type === "scatter") {
      return (
        <Plot
          data={data.map((d) => ({
            x: d.x,
            y: d.y,
            type: "scatter",
            mode: d.mode || "lines",
            name: d.name || "",
          }))}
          layout={layout || { title: "Line Chart" }}
          style={{ width: "100%", height: "400px" }}
        />
      );
    }

    // Bar chart
    if (data[0].type === "bar") {
      return (
        <Plot
          data={data.map((d) => ({
            x: d.x,
            y: d.y,
            type: "bar",
            name: d.name || "",
          }))}
          layout={layout || { title: "Bar Chart" }}
          style={{ width: "100%", height: "400px" }}
        />
      );
    }

    // Pie chart
    if (data[0].type === "pie") {
      return (
        <Plot
          data={[
            {
              values: data[0].values,
              labels: data[0].labels,
              type: "pie",
              textinfo: "label+percent",
            },
          ]}
          layout={layout || { title: "Pie Chart" }}
          style={{ width: "100%", height: "400px" }}
        />
      );
    }

    return null;
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl flex flex-col h-[80vh] overflow-hidden">
          {/* Header */}
          <header className="p-4 border-b bg-gray-50 text-center">
            <h3 className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2">
              <Sparkles className="w-6 h-6 text-blue-600" />
              AI Document & Financial Assistant
            </h3>
            <p className="text-sm text-gray-600">
              {uploadedFile ? (
                <>
                  <FileText className="inline w-4 h-4 text-blue-500 mr-1" />
                  Document mode: <strong>{uploadedFile}</strong> — Ask questions related to your file
                </>
              ) : (
                <>
                  <MessageCircle className="inline w-4 h-4 text-blue-500 mr-1" />
                  Financial mode — Ask about finance, investments, or analytics
                </>
              )}
            </p>
          </header>

          {/* Upload */}
          <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 flex items-center gap-2">
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileUpload}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
              />
              {uploadedFile && (
                <button
                  onClick={clearDocument}
                  className="flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                >
                  <Trash className="w-4 h-4" /> Clear
                </button>
              )}
            </div>
            <p className="text-sm text-gray-600 mt-2 sm:mt-0 italic bg-blue-50 px-3 py-1 rounded-md">
              📄 Upload your <strong>bank statement</strong> or any <strong>financial record</strong> to get personalized financial assistance.
            </p>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 1 && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-gray-700">
                <h4 className="font-semibold mb-2 text-blue-600 flex items-center gap-2">
                  <Sparkles className="w-5 h-5" /> Welcome! Let’s get started
                </h4>
                <p className="text-sm mb-3">You can try asking one of these:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(q)}
                      className="px-3 py-1.5 bg-white border border-blue-200 rounded-full text-sm text-blue-600 hover:bg-blue-100 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) =>
              msg.isIntro ? null : (
                <div key={idx} className={`flex ${msg.user ? "justify-end" : "justify-start"} flex-col`}>
                  <div
                    className={`max-w-xs md:max-w-md px-4 py-3 rounded-2xl shadow-md ${
                      msg.user
                        ? "bg-blue-600 text-white rounded-br-none"
                        : "bg-gray-200 text-gray-900 rounded-bl-none"
                    }`}
                  >
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                  {msg.chart && <div className="mt-3">{renderChart(msg.chart)}</div>}
                </div>
              )
            )}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-gray-200 text-gray-900 rounded-2xl rounded-bl-none px-4 py-3 shadow-md">
                  <div className="flex space-x-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-300"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t bg-white flex items-center space-x-3">
            <button
              onClick={toggleRecording}
              className={`p-3 rounded-full shadow-lg transition-all ${
                isRecording ? "bg-red-500 text-white animate-pulse" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              <Mic className="w-6 h-6" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type or speak your message..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => sendMessage()}
              className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 shadow-lg transition"
            >
              <Send className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ChatBot;
