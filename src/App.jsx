import React, { useState, useEffect, useMemo } from 'react';
import {
  Settings, Home, ArrowLeft, Plus, Trash2, Edit2, Check, X,
  ChevronUp, ChevronDown, BarChart3, Calendar as CalendarIcon,
  Users, Sparkles, RotateCcw, Download, Copy, ChevronLeft, ChevronRight,
  PieChart, Smile, FolderOpen, Save
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell, LabelList
} from 'recharts';

/* ============================================================
   CONSTANTS
   ============================================================ */

const STORAGE_KEYS = {
  PROFILES: 'kinder:profiles:v1',
  RECORDS: 'kinder:records:v1',
  CURRENT: 'kinder:currentProfileId:v1',
};

const EMOJI_LIBRARY = [
  // 긍정
  '😊','😄','😁','🥰','😍','🤗','🙂','😌','😇','🥹','😋','😎','🤩','🥳','☺️','😆',
  // 부정/스트레스
  '😠','😡','🤬','😤','😰','😨','😱','😟','😦','😢','😭','😩','😣','😖','😫','😓',
  // 차분/조용
  '😔','😞','😪','😴','😐','😑','🙄','😒','😕','🫤','😬','🥱','😶','🫥','🤐','😯',
  // 생각/기타
  '🤔','🤨','🧐','🤓','😏','🥺','🤫','🫡','🤠','🤕','🤒','🥶','🥵','🤯','😵','😲',
];

const DEFAULT_PROFILE = () => ({
  id: 'profile_' + Math.random().toString(36).slice(2, 9),
  name: '해님반',
  children: ['민수', '지은', '하준', '서연', '예린', '도윤', '시아', '준호'],
  emotionCategories: [
    {
      id: 'red',
      name: '부정 감정',
      color: '#FF8A8A',
      emotions: [
        { id: 'red_1', name: '화났어요', icon: '😠' },
        { id: 'red_2', name: '스트레스', icon: '😰' },
        { id: 'red_3', name: '불안해요', icon: '😟' },
        { id: 'red_4', name: '답답해요', icon: '😤' },
      ],
    },
    {
      id: 'yellow',
      name: '긍정 감정',
      color: '#FFCB3D',
      emotions: [
        { id: 'yellow_1', name: '좋아', icon: '😊' },
        { id: 'yellow_2', name: '행복해', icon: '😄' },
        { id: 'yellow_3', name: '기뻐', icon: '🥰' },
        { id: 'yellow_4', name: '뿌듯해', icon: '😁' },
      ],
    },
    {
      id: 'blue',
      name: '차분한 감정',
      color: '#7FB3E8',
      emotions: [
        { id: 'blue_1', name: '외로워요', icon: '😔' },
        { id: 'blue_2', name: '지루해', icon: '😐' },
        { id: 'blue_3', name: '지쳐', icon: '😪' },
        { id: 'blue_4', name: '시무룩해', icon: '😞' },
      ],
    },
    {
      id: 'green',
      name: '편안한 감정',
      color: '#88D8A0',
      emotions: [
        { id: 'green_1', name: '편안해', icon: '😌' },
        { id: 'green_2', name: '만족스러워', icon: '🙂' },
        { id: 'green_3', name: '감사해요', icon: '🥹' },
        { id: 'green_4', name: '따뜻해요', icon: '🤗' },
      ],
    },
  ],
});

const KOR_DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const WEEK_LABELS = ['월', '화', '수', '목', '금'];

/* ============================================================
   HELPERS
   ============================================================ */

const uid = () => Math.random().toString(36).slice(2, 10);

const dateKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatKR = (d) =>
  `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${KOR_DAYS[d.getDay()]}요일`;

const shortDate = (d) => `${d.getMonth() + 1}/${d.getDate()}`;

// Returns Mon-Fri Date objects for the week containing `date`
const getWeekdays = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  return Array.from({ length: 5 }, (_, i) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    return dt;
  });
};

const safeStorageGet = (key) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};

const safeStorageSet = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('storage set failed', e);
  }
};

/* ============================================================
   GLOBAL STYLES (Korean fonts + animations)
   ============================================================ */

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Jua&family=Noto+Sans+KR:wght@400;500;700;900&display=swap');
    .font-display { font-family: 'Jua', 'Noto Sans KR', sans-serif; letter-spacing: 0.02em; }
    .font-hand { font-family: 'Gaegu', 'Noto Sans KR', sans-serif; }
    .font-body { font-family: 'Noto Sans KR', sans-serif; }
    @keyframes float-y { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-8px) } }
    @keyframes pop-in { 0% { transform: scale(0.6); opacity: 0 } 60% { transform: scale(1.08); opacity: 1 } 100% { transform: scale(1); opacity: 1 } }
    @keyframes wiggle { 0%,100% { transform: rotate(-2deg) } 50% { transform: rotate(2deg) } }
    @keyframes fade-up { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }
    @keyframes confetti { 0% { transform: translateY(-10px) rotate(0); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(120px) rotate(540deg); opacity: 0 } }
    .anim-float { animation: float-y 3s ease-in-out infinite; }
    .anim-pop { animation: pop-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
    .anim-wiggle { animation: wiggle 1.4s ease-in-out infinite; }
    .anim-fade-up { animation: fade-up 0.5s ease-out both; }
    .anim-confetti { animation: confetti 1.4s ease-out forwards; }
    .grain {
      background-image: radial-gradient(circle at 1px 1px, rgba(160,120,80,0.06) 1px, transparent 0);
      background-size: 18px 18px;
    }
    .scrollbar-cute::-webkit-scrollbar { width: 10px }
    .scrollbar-cute::-webkit-scrollbar-thumb { background: #f5d6a8; border-radius: 99px }
    .scrollbar-cute::-webkit-scrollbar-track { background: transparent }
  `}</style>
);

/* ============================================================
   APP ROOT
   ============================================================ */

export default function App() {
  const [screen, setScreen] = useState('home'); // home | settings | names | emotions | confirm | dashboard
  const [loading, setLoading] = useState(true);

  const [profiles, setProfiles] = useState([DEFAULT_PROFILE()]);
  const [currentProfileId, setCurrentProfileId] = useState(null);
  const [records, setRecords] = useState([]); // [{date, profileId, checks: [{childName, categoryId, emotionId, timestamp}]}]

  const [selectedChild, setSelectedChild] = useState(null);
  const [pendingEmotion, setPendingEmotion] = useState(null); // {categoryId, emotionId}

  // Initial load
  useEffect(() => {
    const p = safeStorageGet(STORAGE_KEYS.PROFILES);
    const r = safeStorageGet(STORAGE_KEYS.RECORDS);
    const c = safeStorageGet(STORAGE_KEYS.CURRENT);
    const initialProfiles = Array.isArray(p) && p.length ? p : [DEFAULT_PROFILE()];
    setProfiles(initialProfiles);
    setRecords(Array.isArray(r) ? r : []);
    setCurrentProfileId(c && initialProfiles.some(x => x.id === c) ? c : initialProfiles[0].id);
    setLoading(false);
  }, []);

  // Persist
  useEffect(() => { if (!loading) safeStorageSet(STORAGE_KEYS.PROFILES, profiles); }, [profiles, loading]);
  useEffect(() => { if (!loading) safeStorageSet(STORAGE_KEYS.RECORDS, records); }, [records, loading]);
  useEffect(() => { if (!loading && currentProfileId) safeStorageSet(STORAGE_KEYS.CURRENT, currentProfileId); }, [currentProfileId, loading]);

  const currentProfile = profiles.find(p => p.id === currentProfileId) || profiles[0];

  /* ----- check actions ----- */
  const todayChecks = useMemo(() => {
    const today = dateKey();
    const rec = records.find(r => r.date === today && r.profileId === currentProfile?.id);
    return rec ? rec.checks : [];
  }, [records, currentProfile]);

  const recordCheck = (childName, categoryId, emotionId) => {
    const today = dateKey();
    setRecords(prev => {
      const idx = prev.findIndex(r => r.date === today && r.profileId === currentProfile.id);
      const newCheck = { childName, categoryId, emotionId, timestamp: new Date().toISOString() };
      if (idx === -1) {
        return [...prev, { date: today, profileId: currentProfile.id, checks: [newCheck] }];
      }
      const next = [...prev];
      const filtered = next[idx].checks.filter(c => c.childName !== childName);
      next[idx] = { ...next[idx], checks: [...filtered, newCheck] };
      return next;
    });
  };

  const resetTodayChecks = () => {
    const today = dateKey();
    setRecords(prev => prev.filter(r => !(r.date === today && r.profileId === currentProfile.id)));
  };

  if (loading || !currentProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFF6E5' }}>
        <GlobalStyles />
        <div className="text-3xl font-display text-amber-900 anim-pop">불러오는 중...</div>
      </div>
    );
  }

  /* ----- screens ----- */
  return (
    <div
      className="min-h-screen w-full font-body grain"
      style={{
        background:
          'radial-gradient(1200px 600px at 10% 0%, #FFE9C4 0%, transparent 50%), radial-gradient(900px 600px at 100% 100%, #FFD8E5 0%, transparent 50%), linear-gradient(180deg, #FFF6E5 0%, #FFEFD9 100%)',
      }}
    >
      <GlobalStyles />

      {screen === 'home' && (
        <HomeScreen
          profile={currentProfile}
          profiles={profiles}
          onChangeProfile={setCurrentProfileId}
          onStart={() => setScreen('names')}
          onSettings={() => setScreen('settings')}
          onDashboard={() => setScreen('dashboard')}
          todayChecks={todayChecks}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          profiles={profiles}
          setProfiles={setProfiles}
          currentProfileId={currentProfileId}
          setCurrentProfileId={setCurrentProfileId}
          onClose={() => setScreen('home')}
        />
      )}

      {screen === 'names' && (
        <NameSelectionScreen
          profile={currentProfile}
          todayChecks={todayChecks}
          onPick={(name) => {
            setSelectedChild(name);
            setScreen('emotions');
          }}
          onBack={() => setScreen('home')}
          onDashboard={() => setScreen('dashboard')}
        />
      )}

      {screen === 'emotions' && selectedChild && (
        <EmotionSelectionScreen
          profile={currentProfile}
          childName={selectedChild}
          onPick={(categoryId, emotionId) => {
            setPendingEmotion({ categoryId, emotionId });
            setScreen('confirm');
          }}
          onBack={() => setScreen('names')}
          onHome={() => setScreen('home')}
        />
      )}

      {screen === 'confirm' && selectedChild && pendingEmotion && (
        <ConfirmScreen
          profile={currentProfile}
          childName={selectedChild}
          pending={pendingEmotion}
          onConfirm={() => {
            recordCheck(selectedChild, pendingEmotion.categoryId, pendingEmotion.emotionId);
            setPendingEmotion(null);
            setSelectedChild(null);
            setScreen('names');
          }}
          onRedo={() => setScreen('emotions')}
        />
      )}

      {screen === 'dashboard' && (
        <DashboardScreen
          profile={currentProfile}
          records={records}
          onClose={() => setScreen('home')}
          onStart={() => setScreen('names')}
          onResetToday={resetTodayChecks}
        />
      )}
    </div>
  );
}

/* ============================================================
   HOME SCREEN
   ============================================================ */

function HomeScreen({ profile, profiles, onChangeProfile, onStart, onSettings, onDashboard, todayChecks }) {
  const today = new Date();
  const checkedCount = todayChecks.length;
  const totalCount = profile.children.length;

  return (
    <div className="min-h-screen flex flex-col items-center justify-between p-8 lg:p-12 relative">
      {/* Top bar */}
      <div className="w-full flex items-center justify-between max-w-7xl">
        <div className="flex items-center gap-3">
          <div className="text-5xl anim-float">🌈</div>
          <div>
            <div className="text-sm text-amber-700 font-body">오늘의 기분</div>
            <div className="font-display text-2xl text-amber-900">감정 체크</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={profile.id}
            onChange={(e) => onChangeProfile(e.target.value)}
            className="px-5 py-3 rounded-2xl bg-white/80 backdrop-blur border-2 border-amber-200 font-display text-lg text-amber-900 cursor-pointer shadow-sm hover:shadow-md transition"
          >
            {profiles.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <IconButton onClick={onDashboard} label="대시보드">
            <BarChart3 className="w-6 h-6" />
          </IconButton>
          <IconButton onClick={onSettings} label="설정">
            <Settings className="w-6 h-6" />
          </IconButton>
        </div>
      </div>

      {/* Center hero */}
      <div className="flex flex-col items-center text-center max-w-2xl">
        <div className="anim-pop mb-4 flex items-center gap-2">
          <span className="text-7xl anim-wiggle inline-block">☀️</span>
          <span className="text-7xl anim-float inline-block">🌷</span>
          <span className="text-7xl anim-wiggle inline-block" style={{ animationDelay: '0.3s' }}>🦋</span>
        </div>

        <h1 className="font-display text-5xl lg:text-7xl text-amber-900 mb-3 anim-fade-up">
          좋은 아침이에요!
        </h1>
        <p className="font-hand text-2xl lg:text-3xl text-amber-700 mb-2 anim-fade-up" style={{ animationDelay: '0.1s' }}>
          {formatKR(today)}
        </p>
        <div className="inline-flex items-center gap-2 px-5 py-2 bg-white/70 rounded-full border-2 border-amber-200 mb-10 anim-fade-up" style={{ animationDelay: '0.2s' }}>
          <Users className="w-5 h-5 text-amber-700" />
          <span className="font-display text-xl text-amber-900">{profile.name}</span>
          <span className="text-amber-500">·</span>
          <span className="font-body text-amber-700">{checkedCount} / {totalCount} 명 체크</span>
        </div>

        <button
          onClick={onStart}
          className="group relative px-16 py-8 rounded-[2.5rem] font-display text-4xl lg:text-5xl text-white shadow-2xl transition-all hover:scale-105 active:scale-95 anim-fade-up"
          style={{
            background: 'linear-gradient(135deg, #FF9F6B 0%, #FF6B9D 50%, #C77DFF 100%)',
            boxShadow: '0 20px 50px -10px rgba(255,107,157,0.6), inset 0 -6px 0 rgba(0,0,0,0.1)',
            animationDelay: '0.3s',
          }}
        >
          <span className="flex items-center gap-4">
            <Sparkles className="w-10 h-10 group-hover:rotate-12 transition" />
            감정 체크 시작하기
            <Sparkles className="w-10 h-10 group-hover:-rotate-12 transition" />
          </span>
        </button>

        <button
          onClick={onDashboard}
          className="mt-6 font-hand text-xl text-amber-700 underline decoration-wavy decoration-amber-400 underline-offset-4 hover:text-amber-900 transition anim-fade-up"
          style={{ animationDelay: '0.4s' }}
        >
          오늘 결과 보기 →
        </button>
      </div>

      <div className="text-amber-700/70 font-hand text-sm">
        만 5세 유아용 · 전자칠판 최적화
      </div>
    </div>
  );
}

function IconButton({ children, onClick, label }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className="w-14 h-14 rounded-2xl bg-white/80 backdrop-blur border-2 border-amber-200 text-amber-800 flex items-center justify-center shadow-sm hover:shadow-md hover:scale-105 active:scale-95 transition"
    >
      {children}
    </button>
  );
}

/* ============================================================
   NAME SELECTION
   ============================================================ */

function NameSelectionScreen({ profile, todayChecks, onPick, onBack, onDashboard }) {
  const checkedSet = new Set(todayChecks.map(c => c.childName));

  return (
    <div className="min-h-screen p-6 lg:p-10 flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/80 border-2 border-amber-200 font-display text-xl text-amber-900 hover:scale-105 active:scale-95 transition shadow-sm"
        >
          <Home className="w-5 h-5" /> 처음으로
        </button>

        <div className="text-center">
          <div className="font-display text-3xl lg:text-5xl text-amber-900">
            누구의 기분을 체크할까요?
          </div>
          <div className="font-hand text-lg text-amber-700 mt-1">
            내 이름을 콕! 눌러 보세요 👆
          </div>
        </div>

        <button
          onClick={onDashboard}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/80 border-2 border-amber-200 font-display text-xl text-amber-900 hover:scale-105 active:scale-95 transition shadow-sm"
        >
          <BarChart3 className="w-5 h-5" /> 결과보기
        </button>
      </div>

      <div className="flex-1 grid gap-5 content-start" style={{
        gridTemplateColumns: `repeat(auto-fit, minmax(180px, 1fr))`,
      }}>
        {profile.children.map((name, i) => {
          const isChecked = checkedSet.has(name);
          return (
            <button
              key={name + i}
              onClick={() => onPick(name)}
              className="anim-pop relative aspect-square rounded-[2rem] flex flex-col items-center justify-center font-display text-3xl lg:text-4xl shadow-lg transition-all hover:scale-105 active:scale-95"
              style={{
                animationDelay: `${i * 30}ms`,
                background: isChecked
                  ? 'linear-gradient(135deg, #BCE5C9 0%, #88D8A0 100%)'
                  : 'linear-gradient(135deg, #FFFFFF 0%, #FFF0DA 100%)',
                color: isChecked ? '#1F5132' : '#7B4F1A',
                border: `4px solid ${isChecked ? '#88D8A0' : '#FFD8A8'}`,
                boxShadow: isChecked
                  ? '0 12px 24px -8px rgba(136,216,160,0.6), inset 0 -4px 0 rgba(0,0,0,0.06)'
                  : '0 12px 24px -8px rgba(255,180,100,0.3), inset 0 -4px 0 rgba(0,0,0,0.06)',
              }}
            >
              {isChecked && (
                <div className="absolute top-3 right-3 w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <Check className="w-6 h-6" strokeWidth={3} />
                </div>
              )}
              <div className="text-5xl mb-1">{isChecked ? '🌟' : '🙂'}</div>
              <div>{name}</div>
              {isChecked && (
                <div className="font-hand text-sm mt-1 text-emerald-800">체크 완료!</div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   EMOTION SELECTION (2x2 quadrants)
   ============================================================ */

function EmotionSelectionScreen({ profile, childName, onPick, onBack, onHome }) {
  return (
    <div className="min-h-screen p-4 lg:p-6 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/80 border-2 border-amber-200 font-display text-xl text-amber-900 hover:scale-105 active:scale-95 transition shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" /> 이전으로
        </button>

        <div className="text-center anim-pop">
          <div className="font-display text-3xl lg:text-5xl text-amber-900">
            <span className="text-rose-500">{childName}</span>
            <span>이의 오늘 기분은?</span>
          </div>
          <div className="font-hand text-lg text-amber-700 mt-1">
            지금 내 기분과 가장 비슷한 걸 골라봐 💭
          </div>
        </div>

        <button
          onClick={onHome}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/80 border-2 border-amber-200 font-display text-xl text-amber-900 hover:scale-105 active:scale-95 transition shadow-sm"
        >
          <Home className="w-5 h-5" /> 처음으로
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {profile.emotionCategories.map((cat, i) => (
          <CategoryQuadrant
            key={cat.id}
            category={cat}
            onPickEmotion={(emotionId) => onPick(cat.id, emotionId)}
            delay={i * 80}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryQuadrant({ category, onPickEmotion, delay }) {
  return (
    <div
      className="anim-pop rounded-[2rem] p-5 flex flex-col"
      style={{
        animationDelay: `${delay}ms`,
        background: `linear-gradient(135deg, ${hexA(category.color, 0.18)} 0%, ${hexA(category.color, 0.08)} 100%)`,
        border: `4px solid ${category.color}`,
        boxShadow: `0 12px 30px -10px ${hexA(category.color, 0.5)}`,
      }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-10 h-10 rounded-full"
          style={{ background: category.color, boxShadow: `0 4px 0 ${hexA(category.color, 0.4)}` }}
        />
        <div className="font-display text-2xl lg:text-3xl" style={{ color: shadeFor(category.color) }}>
          {category.name}
        </div>
      </div>

      <div
        className="grid gap-3 flex-1 content-start scrollbar-cute overflow-auto"
        style={{
          gridTemplateColumns: `repeat(auto-fit, minmax(120px, 1fr))`,
          maxHeight: 'calc(100vh - 280px)',
        }}
      >
        {category.emotions.map((e, idx) => (
          <button
            key={e.id}
            onClick={() => onPickEmotion(e.id)}
            className="flex flex-col items-center justify-center gap-1 p-3 rounded-2xl bg-white font-display text-lg shadow-sm border-2 transition hover:scale-110 active:scale-95"
            style={{
              borderColor: hexA(category.color, 0.5),
              color: shadeFor(category.color),
              animationDelay: `${idx * 30}ms`,
            }}
          >
            <span className="text-5xl">{e.icon}</span>
            <span>{e.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   CONFIRMATION SCREEN
   ============================================================ */

function ConfirmScreen({ profile, childName, pending, onConfirm, onRedo }) {
  const cat = profile.emotionCategories.find(c => c.id === pending.categoryId);
  const emo = cat?.emotions.find(e => e.id === pending.emotionId);
  if (!cat || !emo) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* confetti */}
      {Array.from({ length: 14 }).map((_, i) => (
        <div
          key={i}
          className="absolute anim-confetti text-3xl"
          style={{
            left: `${(i / 14) * 100}%`,
            top: '10%',
            animationDelay: `${i * 80}ms`,
          }}
        >
          {['🌟','✨','💖','🎈','🌸','⭐'][i % 6]}
        </div>
      ))}

      <div
        className="anim-pop rounded-[2.5rem] p-10 lg:p-14 text-center max-w-xl w-full bg-white"
        style={{
          border: `6px solid ${cat.color}`,
          boxShadow: `0 30px 60px -15px ${hexA(cat.color, 0.5)}`,
        }}
      >
        <div className="font-hand text-2xl text-amber-700 mb-2">{childName}이의 오늘 기분은</div>
        <div className="text-9xl mb-3 anim-float">{emo.icon}</div>
        <div className="font-display text-5xl mb-2" style={{ color: shadeFor(cat.color) }}>
          {emo.name}
        </div>
        <div className="font-hand text-lg text-amber-600 mb-8">{cat.name}</div>

        <div className="font-display text-2xl text-amber-900 mb-6">
          이 기분이 맞아요?
        </div>

        <div className="flex gap-3 justify-center">
          <button
            onClick={onRedo}
            className="px-8 py-5 rounded-2xl bg-white border-4 border-amber-300 font-display text-2xl text-amber-800 hover:scale-105 active:scale-95 transition shadow-md"
          >
            다시 고를래요
          </button>
          <button
            onClick={onConfirm}
            className="px-10 py-5 rounded-2xl font-display text-2xl text-white hover:scale-105 active:scale-95 transition shadow-lg flex items-center gap-2"
            style={{
              background: `linear-gradient(135deg, ${cat.color} 0%, ${shadeFor(cat.color)} 100%)`,
              boxShadow: `0 12px 24px -8px ${hexA(cat.color, 0.6)}`,
            }}
          >
            <Check className="w-7 h-7" strokeWidth={3} /> 네, 맞아요!
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   DASHBOARD
   ============================================================ */

function DashboardScreen({ profile, records, onClose, onStart, onResetToday }) {
  const [tab, setTab] = useState('today'); // today | week
  const [weekAnchor, setWeekAnchor] = useState(new Date());

  const today = new Date();
  const todayStr = dateKey(today);

  const todayChecks = useMemo(() => {
    const rec = records.find(r => r.date === todayStr && r.profileId === profile.id);
    return rec ? rec.checks : [];
  }, [records, profile.id, todayStr]);

  // Today: per-category counts
  const todayStats = useMemo(() => {
    return profile.emotionCategories.map(cat => {
      const count = todayChecks.filter(c => c.categoryId === cat.id).length;
      const sub = cat.emotions.map(e => ({
        name: e.name,
        icon: e.icon,
        count: todayChecks.filter(c => c.emotionId === e.id).length,
      }));
      return { id: cat.id, name: cat.name, color: cat.color, count, sub };
    });
  }, [todayChecks, profile.emotionCategories]);

  const totalToday = todayChecks.length;
  const totalKids = profile.children.length;

  // Weekly stats
  const weekDates = useMemo(() => getWeekdays(weekAnchor), [weekAnchor]);
  const weekData = useMemo(() => {
    return weekDates.map((d, i) => {
      const k = dateKey(d);
      const rec = records.find(r => r.date === k && r.profileId === profile.id);
      const counts = {};
      profile.emotionCategories.forEach(c => { counts[c.id] = 0; });
      if (rec) {
        rec.checks.forEach(c => { if (counts[c.categoryId] !== undefined) counts[c.categoryId]++; });
      }
      return {
        label: WEEK_LABELS[i],
        date: shortDate(d),
        ...counts,
        total: Object.values(counts).reduce((a, b) => a + b, 0),
      };
    });
  }, [weekDates, records, profile]);

  const weekTotal = weekData.reduce((s, d) => s + d.total, 0);
  const weekCategoryTotals = profile.emotionCategories.map(cat => ({
    cat,
    total: weekData.reduce((s, d) => s + (d[cat.id] || 0), 0),
  }));
  const topWeekCat = weekCategoryTotals.reduce((m, x) => x.total > m.total ? x : m, weekCategoryTotals[0]);

  const moveWeek = (delta) => {
    const d = new Date(weekAnchor);
    d.setDate(d.getDate() + delta * 7);
    setWeekAnchor(d);
  };

  const exportCSV = () => {
    const lines = ['날짜,아이이름,대분류,세부감정,시간'];
    records
      .filter(r => r.profileId === profile.id)
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach(r => {
        r.checks.forEach(c => {
          const cat = profile.emotionCategories.find(x => x.id === c.categoryId);
          const emo = cat?.emotions.find(e => e.id === c.emotionId);
          lines.push([
            r.date, c.childName, cat?.name || '', emo?.name || '',
            new Date(c.timestamp).toLocaleTimeString('ko-KR'),
          ].join(','));
        });
      });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emotion_${profile.name}_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="text-4xl">📊</div>
          <div>
            <div className="font-display text-3xl text-amber-900">{profile.name} 감정 대시보드</div>
            <div className="font-hand text-amber-700">{formatKR(today)}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onStart} className="px-5 py-3 rounded-2xl bg-amber-500 text-white font-display text-lg hover:bg-amber-600 transition shadow-md flex items-center gap-2">
            <Smile className="w-5 h-5" /> 감정 체크 시작
          </button>
          <button onClick={exportCSV} className="px-5 py-3 rounded-2xl bg-white border-2 border-amber-200 font-display text-lg text-amber-800 hover:scale-105 transition shadow-sm flex items-center gap-2">
            <Download className="w-5 h-5" /> CSV
          </button>
          <IconButton onClick={onClose} label="닫기"><X className="w-6 h-6" /></IconButton>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[
          { id: 'today', label: '오늘', icon: <CalendarIcon className="w-5 h-5" /> },
          { id: 'week', label: '주간 (월~금)', icon: <BarChart3 className="w-5 h-5" /> },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-6 py-3 rounded-2xl font-display text-lg flex items-center gap-2 transition shadow-sm ${
              tab === t.id ? 'bg-amber-900 text-white' : 'bg-white/70 text-amber-800 border-2 border-amber-200 hover:bg-white'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'today' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Today bar chart */}
          <div className="xl:col-span-2 bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl text-amber-900">📈 오늘의 감정 통계</h2>
              <div className="font-hand text-amber-700">총 {totalToday} / {totalKids} 명</div>
            </div>

            <div className="space-y-4">
              {todayStats.map(s => {
                const pct = totalToday ? Math.round((s.count / totalToday) * 100) : 0;
                return (
                  <div key={s.id}>
                    <div className="flex items-center justify-between mb-1 font-display text-lg" style={{ color: shadeFor(s.color) }}>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full" style={{ background: s.color }} />
                        {s.name}
                      </div>
                      <div>{s.count}명 ({pct}%)</div>
                    </div>
                    <div className="h-8 rounded-full bg-amber-50 overflow-hidden border border-amber-100">
                      <div
                        className="h-full rounded-full transition-all duration-700 flex items-center justify-end pr-3 text-white font-display text-sm"
                        style={{
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, ${s.color} 0%, ${shadeFor(s.color)} 100%)`,
                          minWidth: s.count ? '40px' : '0',
                        }}
                      >
                        {s.count > 0 && s.count}
                      </div>
                    </div>

                    {/* sub breakdown */}
                    {s.count > 0 && (
                      <div className="mt-2 ml-6 flex flex-wrap gap-2">
                        {s.sub.filter(x => x.count > 0).map(x => (
                          <span
                            key={x.name}
                            className="px-3 py-1 rounded-full bg-amber-50 font-hand text-sm flex items-center gap-1"
                            style={{ color: shadeFor(s.color), border: `1px solid ${hexA(s.color, 0.3)}` }}
                          >
                            <span>{x.icon}</span> {x.name} <b>{x.count}</b>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {totalToday === 0 && (
                <div className="text-center py-10 text-amber-700 font-hand text-xl">
                  아직 체크한 친구가 없어요. 시작해 볼까요? 🌱
                </div>
              )}
            </div>
          </div>

          {/* Per-child status */}
          <div className="bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm">
            <h2 className="font-display text-2xl text-amber-900 mb-4">👦 아이별 현황</h2>
            <div className="space-y-2 max-h-[28rem] overflow-auto scrollbar-cute pr-2">
              {profile.children.map(name => {
                const check = todayChecks.find(c => c.childName === name);
                if (check) {
                  const cat = profile.emotionCategories.find(c => c.id === check.categoryId);
                  const emo = cat?.emotions.find(e => e.id === check.emotionId);
                  const t = new Date(check.timestamp);
                  return (
                    <div
                      key={name}
                      className="flex items-center justify-between p-3 rounded-2xl"
                      style={{ background: hexA(cat?.color || '#ddd', 0.15), border: `2px solid ${hexA(cat?.color || '#ddd', 0.4)}` }}
                    >
                      <div className="flex items-center gap-3">
                        <Check className="w-5 h-5 text-emerald-600" strokeWidth={3} />
                        <span className="font-display text-lg text-amber-900">{name}</span>
                      </div>
                      <div className="flex items-center gap-2 font-display" style={{ color: shadeFor(cat?.color || '#888') }}>
                        <span className="text-2xl">{emo?.icon}</span>
                        <span>{emo?.name}</span>
                        <span className="font-body text-xs text-amber-600 ml-2">
                          {String(t.getHours()).padStart(2, '0')}:{String(t.getMinutes()).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={name} className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/50 border-2 border-dashed border-amber-200">
                    <span className="font-display text-lg text-amber-700">{name}</span>
                    <span className="font-hand text-amber-500">⏳ 미체크</span>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => {
                if (confirm('오늘 체크 데이터를 모두 초기화할까요?')) onResetToday();
              }}
              className="mt-4 w-full py-3 rounded-2xl bg-rose-50 text-rose-700 font-display border-2 border-rose-200 hover:bg-rose-100 transition flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> 오늘 데이터 초기화
            </button>
          </div>
        </div>
      )}

      {tab === 'week' && (
        <div className="space-y-5">
          {/* Week navigator */}
          <div className="bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl text-amber-900">
                📅 주간 감정 통계 ({shortDate(weekDates[0])} ~ {shortDate(weekDates[4])})
              </h2>
              <div className="flex gap-2">
                <button onClick={() => moveWeek(-1)} className="px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 font-display hover:bg-amber-200 transition flex items-center gap-1">
                  <ChevronLeft className="w-5 h-5" /> 이전 주
                </button>
                <button onClick={() => setWeekAnchor(new Date())} className="px-4 py-2 rounded-2xl bg-white border-2 border-amber-200 text-amber-800 font-display hover:bg-amber-50 transition">
                  이번 주
                </button>
                <button onClick={() => moveWeek(1)} className="px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 font-display hover:bg-amber-200 transition flex items-center gap-1">
                  다음 주 <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div style={{ width: '100%', height: 360 }}>
              <ResponsiveContainer>
                <BarChart data={weekData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#FCE7C4" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#7B4F1A', fontSize: 16, fontFamily: 'Jua' }}
                    tickFormatter={(v, i) => `${v}\n${weekData[i].date}`}
                  />
                  <YAxis tick={{ fill: '#7B4F1A' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '2px solid #FCE7C4', fontFamily: 'Noto Sans KR' }}
                    labelFormatter={(v, payload) => {
                      const item = payload?.[0]?.payload;
                      return item ? `${v}요일 (${item.date})` : v;
                    }}
                    formatter={(value, name) => {
                      const cat = profile.emotionCategories.find(c => c.id === name);
                      return [`${value}명`, cat?.name || name];
                    }}
                  />
                  <Legend
                    formatter={(value) => {
                      const cat = profile.emotionCategories.find(c => c.id === value);
                      return <span style={{ color: '#7B4F1A', fontFamily: 'Jua' }}>{cat?.name || value}</span>;
                    }}
                  />
                  {profile.emotionCategories.map(cat => (
                    <Bar
                      key={cat.id}
                      dataKey={cat.id}
                      stackId="emotions"
                      fill={cat.color}
                      radius={[8, 8, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Insights + per-day breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm">
              <h3 className="font-display text-xl text-amber-900 mb-3">💡 이번 주 인사이트</h3>
              {weekTotal === 0 ? (
                <div className="font-hand text-amber-700">이번 주에는 아직 기록이 없어요.</div>
              ) : (
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <Sparkles className="w-5 h-5 text-amber-500 mt-1" />
                    <span className="font-body text-amber-900">
                      이번 주 총 <b>{weekTotal}건</b>의 감정 체크가 기록되었어요.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="w-5 h-5 text-rose-400 mt-1" />
                    <span className="font-body text-amber-900">
                      가장 많이 선택된 감정 카테고리는{' '}
                      <b style={{ color: shadeFor(topWeekCat.cat.color) }}>{topWeekCat.cat.name}</b>{' '}
                      ({topWeekCat.total}건) 이에요.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-500 mt-1" />
                    <span className="font-body text-amber-900">
                      카테고리별 비율:{' '}
                      {weekCategoryTotals.map((x, i) => (
                        <span key={x.cat.id}>
                          <b style={{ color: shadeFor(x.cat.color) }}>
                            {x.cat.name} {weekTotal ? Math.round((x.total / weekTotal) * 100) : 0}%
                          </b>
                          {i < weekCategoryTotals.length - 1 ? ' · ' : ''}
                        </span>
                      ))}
                    </span>
                  </li>
                </ul>
              )}
            </div>

            <div className="bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm">
              <h3 className="font-display text-xl text-amber-900 mb-3">📋 요일별 합계</h3>
              <div className="space-y-2">
                {weekData.map((d) => (
                  <div key={d.label} className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/60">
                    <div className="font-display text-amber-900">
                      {d.label}요일 <span className="font-body text-sm text-amber-600">({d.date})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {profile.emotionCategories.map(c => (
                        <span
                          key={c.id}
                          className="font-display text-sm px-2 py-1 rounded-full"
                          style={{
                            background: hexA(c.color, 0.2),
                            color: shadeFor(c.color),
                            opacity: d[c.id] ? 1 : 0.4,
                          }}
                        >
                          {d[c.id] || 0}
                        </span>
                      ))}
                      <span className="font-display text-amber-900 ml-2">총 {d.total}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   SETTINGS
   ============================================================ */

function SettingsScreen({ profiles, setProfiles, currentProfileId, setCurrentProfileId, onClose }) {
  const profile = profiles.find(p => p.id === currentProfileId);
  const [editingChildIdx, setEditingChildIdx] = useState(null);
  const [editingChildVal, setEditingChildVal] = useState('');
  const [newChild, setNewChild] = useState('');
  const [editingProfileName, setEditingProfileName] = useState(false);
  const [profileNameVal, setProfileNameVal] = useState(profile?.name || '');

  useEffect(() => { setProfileNameVal(profile?.name || ''); }, [profile?.id, profile?.name]);

  const updateProfile = (updater) => {
    setProfiles(prev => prev.map(p => p.id === currentProfileId ? updater(p) : p));
  };

  const addChild = () => {
    const v = newChild.trim();
    if (!v) return;
    if (profile.children.length >= 30) return alert('최대 30명까지 추가할 수 있어요.');
    if (profile.children.includes(v)) return alert('이미 같은 이름이 있어요.');
    updateProfile(p => ({ ...p, children: [...p.children, v] }));
    setNewChild('');
  };

  const removeChild = (i) => {
    if (profile.children.length <= 5) return alert('최소 5명은 유지해야 해요.');
    if (!confirm(`"${profile.children[i]}" 을(를) 삭제할까요?`)) return;
    updateProfile(p => ({ ...p, children: p.children.filter((_, idx) => idx !== i) }));
  };

  const moveChild = (i, dir) => {
    updateProfile(p => {
      const next = [...p.children];
      const j = i + dir;
      if (j < 0 || j >= next.length) return p;
      [next[i], next[j]] = [next[j], next[i]];
      return { ...p, children: next };
    });
  };

  const startEditChild = (i) => { setEditingChildIdx(i); setEditingChildVal(profile.children[i]); };
  const saveEditChild = () => {
    const v = editingChildVal.trim();
    if (!v) return;
    updateProfile(p => ({
      ...p,
      children: p.children.map((c, i) => i === editingChildIdx ? v : c),
    }));
    setEditingChildIdx(null);
  };

  // categories
  const updateCategory = (catId, patch) => {
    updateProfile(p => ({
      ...p,
      emotionCategories: p.emotionCategories.map(c => c.id === catId ? { ...c, ...patch } : c),
    }));
  };

  const addEmotion = (catId) => {
    updateProfile(p => ({
      ...p,
      emotionCategories: p.emotionCategories.map(c => {
        if (c.id !== catId) return c;
        if (c.emotions.length >= 15) { alert('한 카테고리에 최대 15개까지 추가할 수 있어요.'); return c; }
        return { ...c, emotions: [...c.emotions, { id: catId + '_' + uid(), name: '새 감정', icon: '🙂' }] };
      }),
    }));
  };

  const updateEmotion = (catId, emoId, patch) => {
    updateProfile(p => ({
      ...p,
      emotionCategories: p.emotionCategories.map(c =>
        c.id !== catId ? c : { ...c, emotions: c.emotions.map(e => e.id === emoId ? { ...e, ...patch } : e) }
      ),
    }));
  };

  const removeEmotion = (catId, emoId) => {
    updateProfile(p => {
      const cat = p.emotionCategories.find(c => c.id === catId);
      if (cat.emotions.length <= 3) { alert('각 카테고리에 최소 3개의 감정은 있어야 해요.'); return p; }
      return {
        ...p,
        emotionCategories: p.emotionCategories.map(c =>
          c.id !== catId ? c : { ...c, emotions: c.emotions.filter(e => e.id !== emoId) }
        ),
      };
    });
  };

  const moveEmotion = (catId, idx, dir) => {
    updateProfile(p => ({
      ...p,
      emotionCategories: p.emotionCategories.map(c => {
        if (c.id !== catId) return c;
        const next = [...c.emotions];
        const j = idx + dir;
        if (j < 0 || j >= next.length) return c;
        [next[idx], next[j]] = [next[j], next[idx]];
        return { ...c, emotions: next };
      }),
    }));
  };

  // profiles
  const newProfile = () => {
    const name = prompt('새 반 이름을 입력하세요', `반 ${profiles.length + 1}`);
    if (!name) return;
    const np = { ...DEFAULT_PROFILE(), id: 'profile_' + uid(), name };
    setProfiles([...profiles, np]);
    setCurrentProfileId(np.id);
  };

  const copyProfile = () => {
    const name = prompt('복사본 이름', profile.name + ' 복사본');
    if (!name) return;
    const np = JSON.parse(JSON.stringify(profile));
    np.id = 'profile_' + uid();
    np.name = name;
    setProfiles([...profiles, np]);
    setCurrentProfileId(np.id);
  };

  const deleteProfile = () => {
    if (profiles.length <= 1) return alert('최소 한 개의 프로필은 있어야 해요.');
    if (!confirm(`"${profile.name}" 프로필을 삭제할까요? (감정 기록은 그대로 유지됩니다)`)) return;
    const remaining = profiles.filter(p => p.id !== currentProfileId);
    setProfiles(remaining);
    setCurrentProfileId(remaining[0].id);
  };

  const resetDefaults = () => {
    if (!confirm('현재 프로필의 감정 카테고리를 기본값으로 되돌릴까요?')) return;
    updateProfile(p => ({ ...p, emotionCategories: DEFAULT_PROFILE().emotionCategories }));
  };

  if (!profile) return null;

  return (
    <div className="min-h-screen p-6 lg:p-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Settings className="w-8 h-8 text-amber-800" />
          <div className="font-display text-3xl text-amber-900">설정 (교사용)</div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="px-5 py-3 rounded-2xl bg-amber-900 text-white font-display text-lg hover:bg-amber-800 transition shadow-md flex items-center gap-2">
            <Save className="w-5 h-5" /> 저장하고 닫기
          </button>
        </div>
      </div>

      {/* Profile selector */}
      <div className="bg-white/80 rounded-3xl p-5 border-2 border-amber-100 shadow-sm mb-5">
        <div className="flex items-center gap-3 flex-wrap">
          <FolderOpen className="w-6 h-6 text-amber-700" />
          <span className="font-display text-lg text-amber-900">프로필 (반):</span>
          <select
            value={currentProfileId}
            onChange={(e) => setCurrentProfileId(e.target.value)}
            className="px-4 py-2 rounded-xl border-2 border-amber-200 font-display text-lg text-amber-900 bg-white"
          >
            {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>

          {editingProfileName ? (
            <>
              <input
                value={profileNameVal}
                onChange={(e) => setProfileNameVal(e.target.value)}
                className="px-3 py-2 rounded-xl border-2 border-amber-300 font-display"
                autoFocus
              />
              <button
                onClick={() => {
                  if (profileNameVal.trim()) updateProfile(p => ({ ...p, name: profileNameVal.trim() }));
                  setEditingProfileName(false);
                }}
                className="px-3 py-2 rounded-xl bg-emerald-500 text-white font-display"
              >
                저장
              </button>
            </>
          ) : (
            <button onClick={() => setEditingProfileName(true)} className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 font-display flex items-center gap-1">
              <Edit2 className="w-4 h-4" /> 이름 수정
            </button>
          )}

          <button onClick={newProfile} className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 font-display flex items-center gap-1">
            <Plus className="w-4 h-4" /> 새 프로필
          </button>
          <button onClick={copyProfile} className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 font-display flex items-center gap-1">
            <Copy className="w-4 h-4" /> 복사
          </button>
          <button onClick={deleteProfile} className="px-3 py-2 rounded-xl bg-rose-100 text-rose-700 font-display flex items-center gap-1">
            <Trash2 className="w-4 h-4" /> 삭제
          </button>
        </div>
      </div>

      {/* Children */}
      <div className="bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm mb-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl text-amber-900 flex items-center gap-2">
            📝 아이 이름 관리
          </h2>
          <span className="font-hand text-amber-700">{profile.children.length} / 30 명 (최소 5명)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-4">
          {profile.children.map((name, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-2xl bg-amber-50/50 border border-amber-100">
              <div className="flex flex-col">
                <button onClick={() => moveChild(i, -1)} className="text-amber-700 hover:text-amber-900 disabled:opacity-30" disabled={i === 0}>
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button onClick={() => moveChild(i, 1)} className="text-amber-700 hover:text-amber-900 disabled:opacity-30" disabled={i === profile.children.length - 1}>
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
              {editingChildIdx === i ? (
                <>
                  <input
                    value={editingChildVal}
                    onChange={(e) => setEditingChildVal(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveEditChild()}
                    className="flex-1 px-2 py-1 rounded-lg border-2 border-amber-300 font-display"
                    autoFocus
                  />
                  <button onClick={saveEditChild} className="p-1 rounded-lg bg-emerald-500 text-white">
                    <Check className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 font-display text-lg text-amber-900 px-2">{name}</span>
                  <button onClick={() => startEditChild(i)} className="p-1 rounded-lg hover:bg-amber-100 text-amber-700">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => removeChild(i)} className="p-1 rounded-lg hover:bg-rose-100 text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={newChild}
            onChange={(e) => setNewChild(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addChild()}
            placeholder="새 아이 이름 입력"
            className="flex-1 px-4 py-2 rounded-xl border-2 border-amber-200 font-display"
          />
          <button onClick={addChild} className="px-5 py-2 rounded-xl bg-amber-500 text-white font-display flex items-center gap-1 hover:bg-amber-600 transition">
            <Plus className="w-5 h-5" /> 아이 추가
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white/80 rounded-3xl p-6 border-2 border-amber-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl text-amber-900">🎨 감정 카테고리 관리</h2>
          <button onClick={resetDefaults} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-display border border-rose-200 flex items-center gap-1 text-sm">
            <RotateCcw className="w-4 h-4" /> 기본값으로 초기화
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {profile.emotionCategories.map(cat => (
            <CategoryEditor
              key={cat.id}
              cat={cat}
              onUpdate={(patch) => updateCategory(cat.id, patch)}
              onAddEmotion={() => addEmotion(cat.id)}
              onUpdateEmotion={(emoId, patch) => updateEmotion(cat.id, emoId, patch)}
              onRemoveEmotion={(emoId) => removeEmotion(cat.id, emoId)}
              onMoveEmotion={(idx, dir) => moveEmotion(cat.id, idx, dir)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CategoryEditor({ cat, onUpdate, onAddEmotion, onUpdateEmotion, onRemoveEmotion, onMoveEmotion }) {
  const [editingId, setEditingId] = useState(null);
  const [editVal, setEditVal] = useState('');
  const [emojiPickerFor, setEmojiPickerFor] = useState(null);

  return (
    <div
      className="rounded-2xl p-4 border-2"
      style={{
        background: hexA(cat.color, 0.08),
        borderColor: cat.color,
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <input
          type="color"
          value={cat.color}
          onChange={(e) => onUpdate({ color: e.target.value })}
          className="w-10 h-10 rounded-lg cursor-pointer border-2 border-white shadow-sm"
        />
        <input
          value={cat.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="flex-1 px-3 py-2 rounded-xl bg-white border-2 font-display text-lg"
          style={{ borderColor: hexA(cat.color, 0.4), color: shadeFor(cat.color) }}
        />
        <span className="font-hand text-xs text-amber-700">{cat.emotions.length}/15</span>
      </div>

      <div className="space-y-1.5 mb-3">
        {cat.emotions.map((e, i) => (
          <div key={e.id} className="relative flex items-center gap-1 p-2 rounded-xl bg-white/80 border border-white">
            <div className="flex flex-col">
              <button onClick={() => onMoveEmotion(i, -1)} disabled={i === 0} className="text-amber-700 disabled:opacity-30">
                <ChevronUp className="w-3 h-3" />
              </button>
              <button onClick={() => onMoveEmotion(i, 1)} disabled={i === cat.emotions.length - 1} className="text-amber-700 disabled:opacity-30">
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
            <button
              onClick={() => setEmojiPickerFor(emojiPickerFor === e.id ? null : e.id)}
              className="text-3xl px-2 hover:scale-110 transition"
              title="이모티콘 변경"
            >
              {e.icon}
            </button>
            {editingId === e.id ? (
              <>
                <input
                  value={editVal}
                  onChange={(ev) => setEditVal(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter') {
                      if (editVal.trim()) onUpdateEmotion(e.id, { name: editVal.trim() });
                      setEditingId(null);
                    }
                  }}
                  className="flex-1 px-2 py-1 rounded-lg border-2 border-amber-300 font-display"
                  autoFocus
                />
                <button onClick={() => { if (editVal.trim()) onUpdateEmotion(e.id, { name: editVal.trim() }); setEditingId(null); }} className="p-1 rounded bg-emerald-500 text-white">
                  <Check className="w-3 h-3" />
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 font-display" style={{ color: shadeFor(cat.color) }}>{e.name}</span>
                <button onClick={() => { setEditingId(e.id); setEditVal(e.name); }} className="p-1 rounded hover:bg-amber-100 text-amber-700">
                  <Edit2 className="w-3 h-3" />
                </button>
                <button onClick={() => onRemoveEmotion(e.id)} className="p-1 rounded hover:bg-rose-100 text-rose-600">
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}

            {emojiPickerFor === e.id && (
              <div className="absolute z-10 top-full left-0 mt-1 bg-white rounded-xl border-2 border-amber-200 shadow-xl p-2 max-w-xs">
                <div className="grid grid-cols-8 gap-1 max-h-40 overflow-auto scrollbar-cute">
                  {EMOJI_LIBRARY.map(em => (
                    <button
                      key={em}
                      onClick={() => { onUpdateEmotion(e.id, { icon: em }); setEmojiPickerFor(null); }}
                      className="text-2xl p-1 hover:bg-amber-100 rounded transition"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={onAddEmotion}
        className="w-full py-2 rounded-xl font-display text-sm transition flex items-center justify-center gap-1"
        style={{ background: hexA(cat.color, 0.25), color: shadeFor(cat.color) }}
      >
        <Plus className="w-4 h-4" /> 감정 추가
      </button>
    </div>
  );
}

/* ============================================================
   COLOR HELPERS
   ============================================================ */

function hexA(hex, a) {
  // hex like #RRGGBB
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function shadeFor(hex) {
  // darken for text contrast
  const h = hex.replace('#', '');
  const r = Math.max(0, parseInt(h.slice(0, 2), 16) - 90);
  const g = Math.max(0, parseInt(h.slice(2, 4), 16) - 90);
  const b = Math.max(0, parseInt(h.slice(4, 6), 16) - 90);
  return `rgb(${r},${g},${b})`;
}
