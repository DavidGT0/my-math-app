import { useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { closeTopDialog } from './components/backHandlers';
import { getStore, loadState, saveState } from './engine/storage';
import { addProfile, updateProfile, deleteProfile, getProfile, recordFreePracticeRound, recordStage, buyItem, toggleWear, recordDuelWin } from './engine/state';
import { initialScreen, backTarget, leaveStage, resolveScreen } from './engine/navigation';
import ProfilePicker from './screens/ProfilePicker';
import ProfileForm from './screens/ProfileForm';
import Home from './screens/Home';
import FreePractice from './screens/FreePractice';
import Stage from './screens/Stage';
import WorldPicker from './screens/WorldPicker';
import WorldPath from './screens/WorldPath';
import Closet from './screens/Closet';
import DuelSetup from './screens/DuelSetup';
import Duel from './screens/Duel';
import './App.css';
import './screens/screens.css';

function App() {
    const [store] = useState(getStore);
    const [state, setState] = useState(() => loadState(store));
    const [requestedScreen, setScreen] = useState(() => initialScreen(state.profiles.length));
    // Bumped every time a stage opens, so each visit plans a fresh stage.
    const [stageVisit, setStageVisit] = useState(0);
    // Bumped for every new duel round, so "again" starts a fresh race.
    const [duelVisit, setDuelVisit] = useState(0);
    const profileCount = state.profiles.length;

    // A screen that cannot be shown (a player who is gone, a locked stage...) falls back to one that can.
    const screen = resolveScreen(requestedScreen, state);
    const profile = screen.profileId != null ? getProfile(state, screen.profileId) : undefined;
    const opponent = screen.name === 'duel' ? getProfile(state, screen.opponentId) : undefined;

    useEffect(() => saveState(store, state), [store, state]);

    // Android hardware back button: close an open dialog, else go one screen back;
    // leave the app only from the first screen.
    // Registered once; it reads the screen now shown through a ref.
    const onBackRef = useRef(null);
    useEffect(() => {
        onBackRef.current = () => {
            if (closeTopDialog()) return;
            const target = backTarget(screen, profileCount);
            if (target) setScreen(target);
            else CapacitorApp.exitApp();
        };
    });
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return undefined;
        const listener = CapacitorApp.addListener('backButton', () => onBackRef.current?.());
        return () => { listener.then((l) => l.remove()); };
    }, []);

    let content;
    switch (screen.name) {
        case 'picker':
            content = (
                <ProfilePicker
                    profiles={state.profiles}
                    onPick={(id) => setScreen({ name: 'home', profileId: id })}
                    onAdd={() => setScreen({ name: 'profile-form' })}
                    onEdit={(id) => setScreen({ name: 'profile-form', editingId: id })}
                />
            );
            break;
        case 'profile-form': {
            const editing = screen.editingId ? getProfile(state, screen.editingId) : undefined;
            content = (
                <ProfileForm
                    key={screen.editingId ?? 'new'}
                    mode={editing ? 'edit' : 'create'}
                    initial={editing}
                    isFirstProfile={profileCount === 0}
                    onCancel={profileCount > 0 ? () => setScreen({ name: 'picker' }) : undefined}
                    onSubmit={(input) => {
                        const res = editing ? updateProfile(state, editing.id, input) : addProfile(state, input);
                        if (!res.ok) return res.error;
                        setState(res.state);
                        setScreen(editing ? { name: 'picker' } : { name: 'home', profileId: res.profileId });
                        return null;
                    }}
                    onDelete={editing ? () => {
                        const next = deleteProfile(state, editing.id);
                        setState(next);
                        setScreen(initialScreen(next.profiles.length));
                    } : undefined}
                />
            );
            break;
        }
        case 'home':
            content = (
                <Home
                    profile={profile}
                    onFreePractice={() => setScreen({ name: 'free-practice', profileId: profile.id })}
                    onSwitchPlayer={() => setScreen({ name: 'picker' })}
                    onJourney={() => setScreen({ name: 'worlds', profileId: profile.id })}
                    onCloset={() => setScreen({ name: 'closet', profileId: profile.id })}
                    canDuel={profileCount >= 2}
                    onDuel={() => setScreen({ name: 'duel-setup', profileId: profile.id })}
                />
            );
            break;
        case 'free-practice':
            content = (
                <FreePractice
                    profile={profile}
                    onRoundEnd={(round) => setState((s) => recordFreePracticeRound(s, profile.id, round))}
                    onExit={() => setScreen({ name: 'home', profileId: profile.id })}
                />
            );
            break;
        case 'closet':
            content = (
                <Closet
                    profile={profile}
                    onBuy={(itemId) => {
                        const res = buyItem(state, profile.id, itemId);
                        if (!res.ok) return res.error;
                        // Applied to the latest state, in case anything changed since this render.
                        setState((s) => {
                            const latest = buyItem(s, profile.id, itemId);
                            return latest.ok ? latest.state : s;
                        });
                        return null;
                    }}
                    onWear={(itemId) => setState((s) => toggleWear(s, profile.id, itemId))}
                    onBack={() => setScreen({ name: 'home', profileId: profile.id })}
                />
            );
            break;
        case 'worlds':
            content = (
                <WorldPicker
                    profile={profile}
                    onPick={(worldId) => setScreen({ name: 'world', profileId: profile.id, worldId })}
                    onBack={() => setScreen({ name: 'home', profileId: profile.id })}
                />
            );
            break;
        case 'world':
            content = (
                <WorldPath
                    profile={profile}
                    worldId={screen.worldId}
                    hopFrom={screen.hopFrom}
                    onPlay={(index) => {
                        setStageVisit((v) => v + 1);
                        const firstTime = index === profile.journey[screen.worldId].length;
                        setScreen({ name: 'stage', profileId: profile.id, worldId: screen.worldId, index, firstTime });
                    }}
                    onBack={() => setScreen({ name: 'worlds', profileId: profile.id })}
                />
            );
            break;
        case 'stage': {
            const place = screen.worldId ? { worldId: screen.worldId, index: screen.index } : undefined;
            content = (
                <Stage
                    key={stageVisit}
                    profile={profile}
                    place={place}
                    onComplete={(summary) => {
                        setState((s) => recordStage(
                            s, profile.id, summary.results, place && { ...place, stars: summary.stars },
                        ));
                        setScreen((s) => ({ ...s, completed: true }));
                    }}
                    onExit={() => setScreen(leaveStage(screen))}
                />
            );
            break;
        }
        case 'duel-setup':
            content = (
                <DuelSetup
                    others={state.profiles.filter((p) => p.id !== profile.id)}
                    onPick={(opponentId) => {
                        setDuelVisit((v) => v + 1);
                        setScreen({ name: 'duel', profileId: profile.id, opponentId });
                    }}
                    onBack={() => setScreen({ name: 'home', profileId: profile.id })}
                />
            );
            break;
        case 'duel':
            content = (
                <Duel
                    key={duelVisit}
                    players={[profile, opponent]}
                    onWin={(index) => setState((s) => recordDuelWin(s, [profile.id, opponent.id][index]))}
                    onAgain={() => setDuelVisit((v) => v + 1)}
                    onExit={() => setScreen({ name: 'home', profileId: profile.id })}
                />
            );
            break;
        default:
            content = null;
    }

    return <div className="game-container">{content}</div>;
}

export default App;
