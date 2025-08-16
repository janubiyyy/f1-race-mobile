import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Button,
  PanResponder,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { BoxPos, loadLayout, saveLayout } from "../storage/layoutStorage";
import { colors, radius, shadow } from "../theme";

type Item = { id: string; label: string; color: string; size: number };

const BASE_ITEMS = [
  { id: "item_1", label: "Barang 1", color: "#FCA5A5" },
  { id: "item_2", label: "Barang 2", color: "#86EFAC" },
  { id: "item_3", label: "Barang 3", color: "#93C5FD" },
  { id: "item_4", label: "Barang 4", color: "#FCD34D" },
  { id: "item_5", label: "Barang 5", color: "#A5B4FC" },
] as const;

const GAP = 10;

export default function DragDropScreen() {
  const { width } = useWindowDimensions();
  const CONTAINER_W = Math.min(width - 32, 600);
  const CONTAINER_H = 300;

  // ukuran item responsif 60..88 px
  const ITEM_SIZE = useMemo(() => {
    const ideal = Math.floor((CONTAINER_W - GAP * 6) / 5);
    return Math.min(88, Math.max(60, ideal));
  }, [CONTAINER_W]);

  // hitung kolom per baris (pakai area penuh rak; kita center per-baris nanti)
  const ITEMS_PER_ROW = useMemo(
    () => Math.max(1, Math.floor((CONTAINER_W + GAP) / (ITEM_SIZE + GAP))),
    [CONTAINER_W, ITEM_SIZE]
  );
  const ROWS = Math.ceil(BASE_ITEMS.length / ITEMS_PER_ROW);
  const SHELF_Y = CONTAINER_H + 16;
  const SHELF_H = ROWS * ITEM_SIZE + (ROWS - 1) * GAP + 16;

  const ITEMS: Item[] = useMemo(
    () => BASE_ITEMS.map((b) => ({ ...b, size: ITEM_SIZE })),
    [ITEM_SIZE]
  );

  const [placed, setPlaced] = useState<BoxPos[]>([]);
  const posRef = useRef<Record<string, { x: number; y: number }>>({});
  const animRef = useRef<Record<string, Animated.ValueXY>>({});
  const startRef = useRef<Record<string, { x: number; y: number }>>({});

  const ensureAnim = (id: string) =>
    animRef.current[id] ??
    (animRef.current[id] = new Animated.ValueXY({ x: 0, y: 0 }));

  // posisi default: CENTER per baris
  const defaultPos = useMemo(() => {
    const obj: Record<string, { x: number; y: number }> = {};
    const fullRows = Math.floor(BASE_ITEMS.length / ITEMS_PER_ROW);
    const remainder = BASE_ITEMS.length % ITEMS_PER_ROW || ITEMS_PER_ROW;

    BASE_ITEMS.forEach((b, idx) => {
      const row = Math.floor(idx / ITEMS_PER_ROW);
      const col = idx % ITEMS_PER_ROW;
      const colsThisRow = row < fullRows ? ITEMS_PER_ROW : remainder;
      const usedW = colsThisRow * ITEM_SIZE + (colsThisRow - 1) * GAP;
      const startX = Math.max(0, Math.floor((CONTAINER_W - usedW) / 2)); // center
      const y = SHELF_Y + row * (ITEM_SIZE + GAP);
      const x = startX + col * (ITEM_SIZE + GAP);
      obj[b.id] = { x, y };
    });
    return obj;
  }, [CONTAINER_W, ITEM_SIZE, ITEMS_PER_ROW, SHELF_Y]);

  useEffect(() => {
    (async () => setPlaced(await loadLayout()))();
  }, []);

  // clamp posisi lama jika ukuran berubah
  useEffect(() => {
    if (!placed.length) return;
    const clamped = placed.map((p) => ({
      id: p.id,
      x: Math.max(0, Math.min(p.x, CONTAINER_W - ITEM_SIZE)),
      y: Math.max(0, Math.min(p.y, CONTAINER_H - ITEM_SIZE)),
    }));
    setPlaced(clamped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [CONTAINER_W, CONTAINER_H, ITEM_SIZE]);

  // set posisi visual: saved -> container; lainnya -> rak
  useEffect(() => {
    ITEMS.forEach((it) => {
      const saved = placed.find((p) => p.id === it.id);
      const p = saved ? { x: saved.x, y: saved.y } : defaultPos[it.id];
      posRef.current[it.id] = p;
      ensureAnim(it.id).setValue(p);
    });
  }, [placed, defaultPos, ITEMS]);

  const insideContainer = (x: number, y: number, s: number) =>
    x >= 0 && y >= 0 && x + s <= CONTAINER_W && y + s <= CONTAINER_H;

  const isOverlap = (id: string, x: number, y: number, s: number) => {
    const A = { l: x, t: y, r: x + s, b: y + s };
    return placed
      .filter((p) => p.id !== id)
      .some((p) => {
        const B = { l: p.x, t: p.y, r: p.x + s, b: p.y + s };
        return !(A.r <= B.l || A.l >= B.r || A.b <= B.t || A.t >= B.b);
      });
  };

  const panHandlers = useMemo(() => {
    const h: Record<string, any> = {};
    ITEMS.forEach((it) => {
      const a = ensureAnim(it.id);
      h[it.id] = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRef.current[it.id] = { ...posRef.current[it.id] };
        },
        onPanResponderMove: (_e, g) => {
          const s = startRef.current[it.id];
          const nx = s.x + g.dx,
            ny = s.y + g.dy;
          posRef.current[it.id] = { x: nx, y: ny };
          a.setValue({ x: nx, y: ny });
        },
        onPanResponderRelease: () => {
          const cur = posRef.current[it.id];
          const snapBack = () => {
            const back = defaultPos[it.id];
            posRef.current[it.id] = back;
            Animated.spring(a, {
              toValue: back,
              useNativeDriver: false,
            }).start();
            setPlaced((p) => p.filter((pp) => pp.id !== it.id));
          };
          if (
            !insideContainer(cur.x, cur.y, it.size) ||
            isOverlap(it.id, cur.x, cur.y, it.size)
          ) {
            snapBack();
            return;
          }
          const rel = { id: it.id, x: cur.x, y: cur.y };
          setPlaced((prev) => {
            const next = prev.filter((pp) => pp.id !== it.id).concat(rel);
            void saveLayout(next);
            return next;
          });
        },
      });
    });
    return h;
  }, [placed, defaultPos, CONTAINER_W, CONTAINER_H, ITEMS]);

  return (
    <View style={styles.root}>
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={styles.title}>Drag & Drop — Mobil Kontainer</Text>

        {/* STAGE */}
        <View
          style={[
            styles.stage,
            { width: CONTAINER_W, height: CONTAINER_H + 16 + SHELF_H },
          ]}
        >
          <View
            pointerEvents="none"
            style={[
              styles.container,
              { width: CONTAINER_W, height: CONTAINER_H },
            ]}
          >
            <Text style={styles.hint}>
              {Math.round(CONTAINER_W)}×{CONTAINER_H}px
            </Text>
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.shelf,
              { top: SHELF_Y, width: CONTAINER_W, height: SHELF_H },
            ]}
          />

          {ITEMS.map((it) => {
            const a = ensureAnim(it.id);
            return (
              <Animated.View
                key={it.id}
                {...panHandlers[it.id].panHandlers}
                style={[
                  styles.box,
                  {
                    width: it.size,
                    height: it.size,
                    backgroundColor: it.color,
                    transform: [{ translateX: a.x }, { translateY: a.y }],
                  },
                ]}
              >
                <Text style={styles.boxLabel}>{it.label}</Text>
              </Animated.View>
            );
          })}
        </View>

        <Text style={{ fontWeight: "600", color: colors.text, marginTop: 4 }}>
          Barang
        </Text>
        <Text style={{ color: colors.subtext, marginTop: -6, marginBottom: 8 }}>
          Tarik kotak warna dari rak ke dalam area putus-putus.
        </Text>

        <Button
          title="RESET LAYOUT"
          onPress={async () => {
            setPlaced([]);
            await saveLayout([]);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  title: { fontWeight: "700", fontSize: 18, color: colors.text },
  stage: { position: "relative", alignSelf: "flex-start" },
  container: {
    position: "absolute",
    left: 0,
    top: 0,
    backgroundColor: "#F7FAFC",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#B6C3D1",
    borderRadius: radius.lg,
  },
  shelf: {
    position: "absolute",
    left: 0,
    backgroundColor: "#EFF4FA",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  hint: {
    position: "absolute",
    top: 6,
    right: 10,
    color: "#94A3B8",
    fontSize: 12,
  },
  box: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    zIndex: 10,
    ...shadow.card,
  },
  boxLabel: { color: colors.text, fontWeight: "700", fontSize: 12 },
});
