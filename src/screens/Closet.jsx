import { useRef, useState } from 'react';
import Character from '../art/Character';
import { ItemIcon } from '../art/items';
import ConfirmDialog from '../components/ConfirmDialog';
import { ITEMS, SLOTS, isUnlocked, lookOf } from '../engine/closet';
import { CLOSET_COPY as C, JOURNEY_COPY as J } from '../copy';

// After the buy dialog closes, a quick second tap would land on the tile under it: ignore tiles that long.
const DIALOG_GUARD_MS = 400;
const clock = () => Date.now();

// Buy items with stars and dress the character: one item on the head, the face and the neck.
export default function Closet({ profile, onBuy, onWear, onBack }) {
    const [buying, setBuying] = useState(null);
    const [message, setMessage] = useState('');
    const quietUntilRef = useRef(0);
    const closeDialog = () => {
        quietUntilRef.current = clock() + DIALOG_GUARD_MS;
        setBuying(null);
    };
    const { closet, journey, stars } = profile;
    const look = lookOf(profile);

    const tap = (item) => {
        if (clock() < quietUntilRef.current) return;
        if (isUnlocked(closet, journey, item.id)) {
            setMessage('');
            onWear(item.id);
        } else if (item.world) {
            setMessage(C.specialLocked.replace('{world}', C.worlds[item.world]));
        } else if (stars.balance < item.price) {
            setMessage(C.needMore.replace('{n}', item.price - stars.balance));
        } else {
            setMessage('');
            setBuying(item);
        }
    };

    const stateOf = (item) => {
        if (isUnlocked(closet, journey, item.id)) return look.worn[item.slot] === item.id ? C.stateWorn : C.stateOwned;
        return item.world ? C.stateLocked : C.statePrice.replace('{price}', item.price);
    };

    const badge = (item) => {
        if (isUnlocked(closet, journey, item.id)) return look.worn[item.slot] === item.id ? '👕' : '✓';
        return item.world ? '🔒' : `⭐ ${item.price}`;
    };

    return (
        <div className="screen closet">
            <div className="journey-top">
                <button type="button" className="sticker-btn small" aria-label={J.backAria} onClick={onBack}>→</button>
                <h1 className="screen-title">{C.title}</h1>
                <span className="star-counter" role="img" aria-label={J.starsAria.replace('{n}', stars.balance)}>⭐ {stars.balance}</span>
            </div>
            <div className="closet-hero">
                <Character id={profile.character} size={150} {...look} />
                {message && <span className="bubble">{message}</span>}
            </div>
            {SLOTS.map((slot) => (
                <section key={slot} className="closet-section">
                    <h2 className="closet-slot-title">{C.slots[slot]}</h2>
                    <div className="item-grid">
                        {ITEMS.filter((i) => i.slot === slot).map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                className={`item-tile ${look.worn[item.slot] === item.id ? 'worn' : ''}`}
                                aria-label={`${C.itemLabels[item.id]}, ${stateOf(item)}`}
                                onClick={() => tap(item)}
                            >
                                <ItemIcon id={item.id} size={44} />
                                <span className="item-badge">{badge(item)}</span>
                            </button>
                        ))}
                    </div>
                </section>
            ))}
            {buying && (
                <ConfirmDialog
                    text={C.buyConfirm.replace('{price}', buying.price)}
                    confirmLabel={C.buy}
                    cancelLabel={C.cancel}
                    confirmKind="primary"
                    onConfirm={() => {
                        const error = onBuy(buying.id);
                        closeDialog();
                        if (error === 'not-enough-stars') setMessage(C.needMore.replace('{n}', buying.price - stars.balance));
                    }}
                    onCancel={closeDialog}
                />
            )}
        </div>
    );
}
