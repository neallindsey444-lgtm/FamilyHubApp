// The family map. Map pictures come from OpenFreeMap (OpenStreetMap data),
// which is free and needs no key or account.
import { Camera, Map, Marker, type CameraRef, type LngLatBounds } from '@maplibre/maplibre-react-native';
import { useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { Text, View } from 'react-native';
import type { LivePosition } from '../data/liveLocation';
import type { Member } from '../data/types';
import { Avatar } from './ui';

export interface FamilyMapRef {
  showAll(): void;
  showPerson(memberId: string): void;
}

export interface FamilyMapProps {
  people: LivePosition[];
  members: Record<string, Member>;
  /** Positions this old are faded. */
  isOld: (p: LivePosition) => boolean;
  ref?: Ref<FamilyMapRef>;
}

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const PADDING = { top: 70, right: 60, bottom: 60, left: 60 };

/** A box around everyone, at least a few streets wide so one person isn't over-zoomed. */
function boundsOf(people: LivePosition[]): LngLatBounds {
  const lats = people.map((p) => p.lat);
  const lngs = people.map((p) => p.lng);
  const pad = 0.003;
  return [Math.min(...lngs) - pad, Math.min(...lats) - pad, Math.max(...lngs) + pad, Math.max(...lats) + pad];
}

export function FamilyMap({ people, members, isOld, ref }: FamilyMapProps) {
  const camera = useRef<CameraRef>(null);
  // Only where the map opens; after that it stays where the person moves it.
  const start = useMemo(() => ({ bounds: boundsOf(people), padding: PADDING }), []); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    showAll: () => {
      if (people.length) camera.current?.fitBounds(boundsOf(people), { padding: PADDING, duration: 600 });
    },
    showPerson: (id) => {
      const p = people.find((x) => x.memberId === id);
      if (p) camera.current?.flyTo({ center: [p.lng, p.lat], zoom: 15.5, duration: 800 });
    },
  }));

  return (
    <Map style={{ flex: 1 }} mapStyle={STYLE} logo={false} attribution compass touchPitch={false} androidView="texture">
      <Camera ref={camera} initialViewState={start} />
      {people.map((p) => {
        const m = members[p.memberId];
        return (
          <Marker key={p.memberId} id={p.memberId} lngLat={[p.lng, p.lat]}>
            <View style={{ alignItems: 'center', opacity: isOld(p) ? 0.55 : 1 }} accessibilityLabel={`${m?.name ?? 'Someone'} on the map`}>
              <View style={{ borderRadius: 24, borderWidth: 3, borderColor: m?.color ?? '#3F3D42', backgroundColor: '#FFFFFF' }}>
                <Avatar member={m} size={38} />
              </View>
              <View style={{ marginTop: 2, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7, backgroundColor: '#FFFFFF' }}>
                <Text style={{ color: '#1C1B1F', fontSize: 12, fontWeight: '700' }}>{m?.name ?? 'Someone'}</Text>
              </View>
            </View>
          </Marker>
        );
      })}
    </Map>
  );
}
