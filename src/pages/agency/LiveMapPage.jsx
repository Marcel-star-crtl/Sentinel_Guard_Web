import React, { useEffect, useState, useCallback, useRef } from 'react';
import { GoogleMap, useJsApiLoader, InfoWindow, OverlayView } from '@react-google-maps/api';
import { agencyAPI } from '../../api/endpoints/agency';
import { handleApiError } from '../../api/client';

// ─── Config ───────────────────────────────────────────────────────────────────
const GOOGLE_MAPS_API_KEY = 'AIzaSyCl6oLYgyeDerXyC7aK8pU367Foga0Q_24';

const MAP_CONTAINER_STYLE = {
  width: '100%',
  height: '600px',
  borderRadius: '0.5rem',
};

// Stable options — outside component so object reference never changes
const MAP_OPTIONS = {
  scrollwheel:       true,
  draggable:         true,
  zoomControl:       true,
  mapTypeControl:    true,
  streetViewControl: false,
  fullscreenControl: true,
};

// ─── Status definitions ───────────────────────────────────────────────────────
const STATUS_MAP = {
  verified:      { hex: '#10B981', ring: '#059669', label: 'Verified & On-Post', tw: 'bg-green-500',  border: 'border-green-500',  bg: 'bg-green-50'  },
  'missed-call': { hex: '#F59E0B', ring: '#D97706', label: 'Missed Call',        tw: 'bg-yellow-500', border: 'border-yellow-500', bg: 'bg-yellow-50' },
  'off-duty':    { hex: '#EF4444', ring: '#DC2626', label: 'SOS / Emergency',    tw: 'bg-red-500',    border: 'border-red-500',    bg: 'bg-red-50'    },
};
const getStatusKey = (raw) => {
  if (raw === 'on-duty')     return 'verified';
  if (raw === 'missed-call') return 'missed-call';
  return 'off-duty';
};
const getStyle = (status) => STATUS_MAP[status] ?? STATUS_MAP['off-duty'];

// ─── GuardMarker (OverlayView DOM element) ───────────────────────────────────
const GuardMarker = ({ guard, isSelected, onClick }) => {
  const s = getStyle(guard.status);
  const initials = guard.name
    .split(' ')
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <OverlayView
      position={{ lat: guard.lat, lng: guard.lng }}
      mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
      getPixelPositionOffset={(w, h) => ({ x: -(w / 2), y: -h + 4 })}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`Guard: ${guard.name}`}
        onClick={() => onClick(guard)}
        onKeyDown={(e) => e.key === 'Enter' && onClick(guard)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: 'pointer',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          transform: isSelected ? 'scale(1.25)' : 'scale(1)',
          transformOrigin: 'bottom center',
          transition: 'transform 0.15s ease',
        }}
      >
        {/* Coloured badge */}
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: '50%',
            backgroundColor: s.hex,
            border: '3px solid #ffffff',
            boxShadow: isSelected
              ? `0 0 0 3px ${s.ring}, 0 6px 18px rgba(0,0,0,0.45)`
              : '0 2px 8px rgba(0,0,0,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: '0.5px',
            fontFamily: 'system-ui, sans-serif',
            lineHeight: 1,
          }}
        >
          {initials}
        </div>
        {/* Pin tail */}
        <div
          style={{
            width: 0,
            height: 0,
            borderLeft: '6px solid transparent',
            borderRight: '6px solid transparent',
            borderTop: `9px solid ${s.hex}`,
            marginTop: -1,
          }}
        />
        {/* Name label */}
        <div
          style={{
            marginTop: 3,
            backgroundColor: 'rgba(15,15,15,0.78)',
            color: '#ffffff',
            fontSize: 11,
            fontFamily: 'system-ui, sans-serif',
            fontWeight: 600,
            padding: '2px 6px',
            borderRadius: 4,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {guard.name.split(' ')[0]}
        </div>
      </div>
    </OverlayView>
  );
};

// ─── GeofenceCircle — raw imperative google.maps.Circle ──────────────────────
// Bypasses @react-google-maps/api Circle to avoid the inline-options re-render bug.
const GeofenceCircle = ({ map, guard }) => {
  const circleRef = useRef(null);

  useEffect(() => {
    if (!map || !window.google) return;
    const s = getStyle(guard.status);

    circleRef.current = new window.google.maps.Circle({
      map,
      center:        { lat: guard.lat, lng: guard.lng },
      radius:        Number(guard.siteRadius) || 200,
      fillColor:     s.hex,
      fillOpacity:   0.25,
      strokeColor:   s.hex,
      strokeOpacity: 1.0,
      strokeWeight:  3,
      clickable:     false,
      zIndex:        1,
    });

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, guard.id]); // re-create only when map or guard identity changes

  // Update colour if status changes
  useEffect(() => {
    if (!circleRef.current) return;
    const s = getStyle(guard.status);
    circleRef.current.setOptions({ fillColor: s.hex, strokeColor: s.hex });
  }, [guard.status]);

  return null;
};

// ─── Main component ───────────────────────────────────────────────────────────
const LiveMapPage = () => {
  // useJsApiLoader loads the script once globally — safe across StrictMode
  // double-invocations and component remounts. Never triggers "already presented".
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  const [guards,        setGuards]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [selectedGuard, setSelectedGuard] = useState(null);
  const [mapInstance,   setMapInstance]   = useState(null);

  const guardsRef = useRef([]);

  // ── Fit map bounds to show all circles ────────────────────────────────────
  const fitToGuards = useCallback((map, guardList) => {
    if (!map || !guardList.length || !window.google) return;
    try {
      const G      = window.google.maps;
      const bounds = new G.LatLngBounds();
      guardList.forEach((g) => {
        const r    = Number(g.siteRadius) || 200;
        const dLat = r / 111320;
        const dLng = r / (111320 * Math.cos((g.lat * Math.PI) / 180));
        // LatLng constructor avoids the minified-property-name bug with plain objects
        bounds.extend(new G.LatLng(g.lat + dLat, g.lng + dLng));
        bounds.extend(new G.LatLng(g.lat - dLat, g.lng - dLng));
      });

      // fitBounds is only safe once the map is fully initialised.
      // We defer it with a short timeout to guarantee the map's internal
      // projection is ready, which prevents the "unknown property aj" error.
      setTimeout(() => {
        try {
          map.fitBounds(bounds, 80);
          G.event.addListenerOnce(map, 'bounds_changed', () => {
            const z = map.getZoom() ?? 14;
            if (z > 15) map.setZoom(15);
            if (z < 14) map.setZoom(14);
          });
        } catch (inner) {
          console.warn('fitBounds deferred error (non-fatal):', inner);
        }
      }, 100);
    } catch (e) {
      console.warn('fitToGuards error (non-fatal):', e);
    }
  }, []);

  // ── Map mounted callback ───────────────────────────────────────────────────
  const onMapLoad = useCallback((map) => {
    setMapInstance(map);
    if (guardsRef.current.length > 0) {
      fitToGuards(map, guardsRef.current);
    }
  }, [fitToGuards]);

  // ── Fetch guards ──────────────────────────────────────────────────────────
  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await agencyAPI.getGuards();
        if (!active) return;

        const mapped = (data ?? [])
          .map((g) => {
            const loc  = g.lastLocationUpdate ?? g.location  ?? {};
            const site = g.assignedSiteId     ?? g.site      ?? {};

            const lat = parseFloat(loc.latitude  ?? loc.lat  ?? site.latitude  ?? site.lat  ?? NaN);
            const lng = parseFloat(loc.longitude ?? loc.lng  ?? site.longitude ?? site.lng  ?? NaN);

            return {
              id:         g._id       ?? g.id,
              name:       g.name      ?? g.fullName   ?? 'Unknown',
              lat,
              lng,
              status:     getStatusKey(g.status),
              lastPing:   loc.timestamp
                            ? new Date(loc.timestamp).toLocaleString()
                            : 'N/A',
              site:       site.name   ?? g.siteName   ?? 'Unassigned',
              device:     g.device    ?? g.deviceType ?? 'Unknown',
              siteRadius: Number(site.geofenceRadius) || 200,
            };
          })
          .filter((g) => !isNaN(g.lat) && !isNaN(g.lng));

        guardsRef.current = mapped;
        setGuards(mapped);
      } catch (err) {
        if (!active) return;
        const e = handleApiError(err);
        setError(e.message ?? 'Failed to load guard locations');
      } finally {
        if (active) setLoading(false);
      }

      // Outside try/catch — map errors must never display as "Error Loading Guards"
      if (mapInstance && guardsRef.current.length > 0) {
        fitToGuards(mapInstance, guardsRef.current);
      }
    };

    load();
    return () => { active = false; };
  }, [fitToGuards, mapInstance]);

  const toggleGuard = useCallback(
    (guard) => setSelectedGuard((prev) => (prev?.id === guard.id ? null : guard)),
    []
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Live Guard Tracking</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* MAP PANEL */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow overflow-hidden">

          {/* Loading state — waiting for either API data or Maps script */}
          {(loading || !isLoaded) && !loadError && (
            <div className="h-[600px] flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <div className="animate-spin text-4xl mb-4">🗺️</div>
                <p className="text-gray-600 text-sm">
                  {!isLoaded ? 'Loading Google Maps…' : 'Loading guard locations…'}
                </p>
              </div>
            </div>
          )}

          {/* Maps script failed to load */}
          {loadError && (
            <div className="h-[600px] flex items-center justify-center bg-red-50">
              <div className="text-center px-6">
                <p className="text-red-600 font-semibold mb-1">⚠ Google Maps failed to load</p>
                <p className="text-red-500 text-sm">Check your API key and network connection.</p>
              </div>
            </div>
          )}

          {/* API data error */}
          {!loading && isLoaded && !loadError && error && (
            <div className="h-[600px] flex items-center justify-center bg-red-50">
              <div className="text-center px-6">
                <p className="text-red-600 font-semibold mb-1">⚠ Error Loading Guards</p>
                <p className="text-red-500 text-sm">{error}</p>
              </div>
            </div>
          )}

          {/* Map — rendered once Maps script is loaded and no data error */}
          {isLoaded && !loadError && !error && (
            <GoogleMap
              mapContainerStyle={MAP_CONTAINER_STYLE}
              center={{ lat: 4.0511, lng: 9.7679 }}
              zoom={14}
              onLoad={onMapLoad}
              onClick={() => setSelectedGuard(null)}
              options={MAP_OPTIONS}
            >
              {/* Geofence circles — imperative google.maps.Circle, bypasses library bug */}
              {mapInstance && guards.map((guard) => (
                <GeofenceCircle
                  key={`circle-${guard.id}`}
                  map={mapInstance}
                  guard={guard}
                />
              ))}

              {/* Coloured DOM markers */}
              {mapInstance && guards.map((guard) => (
                <GuardMarker
                  key={`marker-${guard.id}`}
                  guard={guard}
                  isSelected={selectedGuard?.id === guard.id}
                  onClick={toggleGuard}
                />
              ))}

              {/* InfoWindow for selected guard */}
              {mapInstance && selectedGuard && (() => {
                const guard = guards.find((g) => g.id === selectedGuard.id);
                if (!guard) return null;
                const s = getStyle(guard.status);
                return (
                  <InfoWindow
                    position={{ lat: guard.lat, lng: guard.lng }}
                    onCloseClick={() => setSelectedGuard(null)}
                    options={{
                      pixelOffset:    new window.google.maps.Size(0, -62),
                      disableAutoPan: false,
                    }}
                  >
                    <div style={{ padding: '4px 2px', minWidth: 195, fontFamily: 'system-ui, sans-serif' }}>
                      <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 8px', color: '#111' }}>
                        {guard.name}
                      </p>
                      {[
                        ['Site',      guard.site],
                        ['Device',    guard.device],
                        ['Last Ping', guard.lastPing],
                      ].map(([label, value]) => (
                        <p key={label} style={{ fontSize: 12, margin: '3px 0', color: '#444' }}>
                          <strong>{label}:</strong> {value}
                        </p>
                      ))}
                      <p style={{ fontSize: 11, margin: '3px 0', color: '#888', fontFamily: 'monospace' }}>
                        {guard.lat.toFixed(4)}, {guard.lng.toFixed(4)}
                      </p>
                      <p style={{ fontSize: 12, marginTop: 8, fontWeight: 700, color: s.hex }}>
                        {guard.status === 'verified'      ? '✓ On Post'
                         : guard.status === 'missed-call' ? '⚠ Missed Call'
                         : '🚨 Off Duty'}
                      </p>
                    </div>
                  </InfoWindow>
                );
              })()}
            </GoogleMap>
          )}
        </div>

        {/* SIDEBAR */}
        <div className="bg-white rounded-lg shadow p-4 flex flex-col">
          <h2 className="text-lg font-semibold mb-4 text-gray-900">
            Active Guards ({guards.length})
          </h2>

          {(loading || !isLoaded) && (
            <p className="text-sm text-gray-400 animate-pulse">Loading guard locations…</p>
          )}
          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          <div className="space-y-3 flex-1 overflow-y-auto pr-0.5">
            {guards.map((guard) => {
              const s          = getStyle(guard.status);
              const isSelected = selectedGuard?.id === guard.id;
              return (
                <div
                  key={guard.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select guard ${guard.name}`}
                  onClick={() => toggleGuard(guard)}
                  onKeyDown={(e) => e.key === 'Enter' && toggleGuard(guard)}
                  className={[
                    'p-3 rounded border-l-4 cursor-pointer transition-all',
                    'hover:shadow-md focus:outline-none',
                    s.border, s.bg,
                    isSelected ? 'shadow-md outline outline-2 outline-offset-1' : '',
                  ].join(' ')}
                  style={isSelected ? { outlineColor: s.hex } : undefined}
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-semibold text-sm text-gray-900">{guard.name}</p>
                    <span className={`w-3 h-3 rounded-full flex-shrink-0 ${s.tw}`} title={s.label} />
                  </div>
                  <p className="text-xs font-medium text-gray-700">{guard.site}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Device: {guard.device}</p>
                  <p className="text-xs text-gray-500">Last ping: {guard.lastPing}</p>
                  <p className="text-xs text-gray-400 mt-1 font-mono">
                    {!isNaN(guard.lat) && !isNaN(guard.lng)
                      ? `${guard.lat.toFixed(4)}, ${guard.lng.toFixed(4)}`
                      : 'Location unavailable'}
                  </p>
                </div>
              );
            })}
            {!loading && guards.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-10">No guard location data available.</p>
            )}
          </div>

          {/* Legend */}
          <div className="mt-6 pt-4 border-t border-gray-200 flex-shrink-0">
            <p className="text-sm font-semibold text-gray-800 mb-3">Status Legend</p>
            <div className="space-y-2">
              {Object.entries(STATUS_MAP).map(([key, s]) => (
                <div key={key} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${s.tw}`} />
                  <span className="text-xs text-gray-600">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default LiveMapPage;






// import React, { useEffect, useState } from 'react';
// import { GoogleMap, LoadScript, Marker, Circle, InfoWindow } from '@react-google-maps/api';
// import { agencyAPI } from '../../api/endpoints/agency';
// import { handleApiError } from '../../api/client';

// const GOOGLE_MAPS_API_KEY = "AIzaSyCl6oLYgyeDerXyC7aK8pU367Foga0Q_24";
// const mapContainerStyle = {
//   width: '100%',
//   height: '600px',
//   borderRadius: '0.5rem',
// };

// const LiveMapPage = () => {
//   const [guards, setGuards] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [mapCenter, setMapCenter] = useState({ lat: 3.8667, lng: 11.5167 }); // Default: Yaounde, Cameroon
//   const [selectedMarker, setSelectedMarker] = useState(null);

//   // Create marker icon with custom SVG - this needs to be inside component to work properly
//   const getMarkerIcon = (status) => {
//     const initials = guards.find(g => g.status === status)?.name?.split(' ').map(n => n[0]).join('') || '•';
//     return initials;
//   };

//   useEffect(() => {
//     let isActive = true;

//     const loadGuards = async () => {
//       try {
//         setLoading(true);
//         setError('');

//         const data = await agencyAPI.getGuards();
//         console.log('🗺️ Raw API Response:', data); // DEBUG
        
//         if (!isActive) return;

//         const mapped = (data || []).map((guard) => {
//           console.log('🔍 Processing guard:', guard.name, guard); // DEBUG
          
//           // Handle different data structure scenarios
//           const location = guard.lastLocationUpdate || guard.location || {};
//           const site = guard.assignedSiteId || guard.site || {};
          
//           // Extract coordinates - try multiple field names
//           let lat = location.latitude || location.lat || site.latitude || site.lat;
//           let lng = location.longitude || location.lng || site.longitude || site.lng;
          
//           console.log(`📍 ${guard.name}: lat=${lat}, lng=${lng}`); // DEBUG
          
//           return {
//             id: guard._id || guard.id,
//             name: guard.name || guard.fullName || 'Unknown',
//             lat: parseFloat(lat),
//             lng: parseFloat(lng),
//             status: guard.status === 'on-duty' ? 'verified' : guard.status === 'missed-call' ? 'missed-call' : 'off-duty',
//             lastPing: location.timestamp ? new Date(location.timestamp).toLocaleString() : 'N/A',
//             site: site.name || guard.siteName || 'Unassigned',
//             device: guard.device || guard.deviceType || 'Unknown',
//             siteRadius: (site.geofenceRadius || 500), // Default to 500 meters if not available
//           };
//         }).filter(g => !isNaN(g.lat) && !isNaN(g.lng)); // Only include guards with valid coordinates

//         console.log('✅ Mapped Guards:', mapped); // DEBUG
//         setGuards(mapped);

//         // Set map center to first guard's location with proper zoom
//         if (mapped.length > 0) {
//           const centerLat = mapped[0].lat;
//           const centerLng = mapped[0].lng;
//           console.log(`🎯 Map center: lat=${centerLat}, lng=${centerLng}`); // DEBUG
//           setMapCenter({ lat: centerLat, lng: centerLng });
//         }
//       } catch (err) {
//         if (!isActive) return;
//         const apiError = handleApiError(err);
//         console.error('❌ Error loading guards:', apiError); // DEBUG
//         setError(apiError.message || 'Failed to load guard locations');
//       } finally {
//         if (isActive) {
//           setLoading(false);
//         }
//       }
//     };

//     loadGuards();

//     return () => {
//       isActive = false;
//     };
//   }, []);

//   const getStatusColor = (status) => {
//     if (status === 'verified') return '#10B981';
//     if (status === 'missed-call') return '#F59E0B';
//     return '#EF4444';
//   };

//   if (!GOOGLE_MAPS_API_KEY) {
//     return (
//       <div className="space-y-6">
//         <h1 className="text-3xl font-bold text-gray-900">Live Guard Tracking</h1>
//         <div className="bg-red-50 border border-red-200 rounded-lg p-6">
//           <p className="text-red-800 font-semibold">⚠️ Google Maps API Key Missing</p>
//           <p className="text-red-700 mt-2">
//             Please add <code className="bg-red-100 px-2 py-1 rounded">REACT_APP_GOOGLE_MAPS_API_KEY</code> to your <code className="bg-red-100 px-2 py-1 rounded">.env</code> file.
//           </p>
//           <p className="text-red-700 mt-2 text-sm">
//             Example: <code className="bg-red-100 px-2 py-1 rounded">REACT_APP_GOOGLE_MAPS_API_KEY=AIza...</code>
//           </p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       <h1 className="text-3xl font-bold text-gray-900">Live Guard Tracking</h1>

//       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//         {/* Map Container */}
//         <div className="lg:col-span-2 bg-white rounded-lg shadow overflow-hidden">
//           {loading ? (
//             <div className="h-[600px] flex items-center justify-center bg-gray-100">
//               <div className="text-center">
//                 <div className="animate-spin text-4xl mb-4">🗺️</div>
//                 <p className="text-gray-600">Loading map...</p>
//               </div>
//             </div>
//           ) : error ? (
//             <div className="h-[600px] flex items-center justify-center bg-red-50">
//               <div className="text-center">
//                 <p className="text-red-600 font-semibold mb-2">Error Loading Guards</p>
//                 <p className="text-red-500 text-sm">{error}</p>
//               </div>
//             </div>
//           ) : (
//             <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY}>
//               <GoogleMap 
//                 mapContainerStyle={mapContainerStyle} 
//                 center={mapCenter} 
//                 zoom={15}
//                 onClick={() => setSelectedMarker(null)}
//                 onLoad={() => console.log('📍 Map loaded successfully')}
//               >
//                 {/* Markers with geofence circles */}
//                 {guards.length > 0 && guards.map((guard) => {
//                   console.log(`📌 Attempting to render: ${guard.name} at (${guard.lat}, ${guard.lng})`);
//                   return guard.lat && guard.lng ? (
//                     <React.Fragment key={guard.id}>
//                       {/* Geofence Circle */}
//                       <Circle
//                         center={{ lat: guard.lat, lng: guard.lng }}
//                         radius={guard.siteRadius}
//                         options={{
//                           fillColor: getStatusColor(guard.status),
//                           fillOpacity: 0.40,
//                           strokeColor: getStatusColor(guard.status),
//                           strokeOpacity: 1.0,
//                           strokeWeight: 4,
//                         }}
//                         onLoad={() => console.log(`🔵 Circle loaded for ${guard.name}`)}
//                       />

//                       {/* Guard Marker with custom colored SVG icon */}
//                       <Marker
//                         key={`marker-${guard.id}`}
//                         position={{ lat: guard.lat, lng: guard.lng }}
//                         title={`${guard.name} - ${guard.site}`}
//                         icon={getMarkerIcon(guard.status)}
//                         onClick={() => {
//                           console.log(`✅ Clicked: ${guard.name}`);
//                           setSelectedMarker(guard);
//                         }}
//                         onLoad={() => console.log(`📍 Marker loaded for ${guard.name}`)}
//                       />

//                       {/* InfoWindow for selected marker */}
//                       {selectedMarker && selectedMarker.id === guard.id && (
//                         <InfoWindow
//                           position={{ lat: guard.lat, lng: guard.lng }}
//                           onCloseClick={() => setSelectedMarker(null)}
//                           onLoad={() => console.log(`ℹ️ InfoWindow loaded for ${guard.name}`)}
//                         >
//                           <div className="bg-white p-3 rounded shadow-lg max-w-xs">
//                             <h3 className="font-bold text-sm text-grantsman-900">{guard.name}</h3>
//                             <p className="text-xs text-gray-600 mt-1"><strong>Site:</strong> {guard.site}</p>
//                             <p className="text-xs text-gray-600"><strong>Device:</strong> {guard.device}</p>
//                             <p className="text-xs text-gray-600"><strong>Last Ping:</strong> {guard.lastPing}</p>
//                             <p className="text-xs text-gray-600"><strong>Coordinates:</strong> {guard.lat.toFixed(4)}, {guard.lng.toFixed(4)}</p>
//                             <p className={`text-xs mt-2 font-semibold ${
//                               guard.status === 'verified' ? 'text-grantsman-600' :
//                               guard.status === 'missed-call' ? 'text-yellow-600' :
//                               'text-red-600'
//                             }`}>
//                               {guard.status === 'verified' ? '✓ On Post' :
//                                guard.status === 'missed-call' ? '⚠ Missed Call' :
//                                '🚨 Off Duty'}
//                             </p>
//                           </div>
//                         </InfoWindow>
//                       )}
//                     </React.Fragment>
//                   ) : null;
//                 })}
//               </GoogleMap>
//             </LoadScript>
//           )}
//         </div>

//         {/* Sidebar */}
//         <div className="bg-white rounded-lg shadow p-4 flex flex-col">
//           <h2 className="text-lg font-semibold mb-4">Active Guards ({guards.length})</h2>
//           {loading && (
//             <p className="text-sm text-gray-500">Loading guard locations...</p>
//           )}
//           {error && (
//             <p className="text-sm text-red-600">{error}</p>
//           )}
//           <div className="space-y-3 flex-1 overflow-y-auto">
//             {guards.map(guard => (
//               <div key={guard.id} className={`p-3 rounded border-l-4 transition-all ${
//                 guard.status === 'verified' ? 'border-grantsman-500 bg-grantsman-50' :
//                 guard.status === 'missed-call' ? 'border-yellow-500 bg-yellow-50' :
//                 'border-red-500 bg-red-50'
//               }`}>
//                 <div className="flex items-center justify-between mb-2">
//                   <p className="font-medium text-sm">{guard.name}</p>
//                   <span className={`w-3 h-3 rounded-full ${
//                     guard.status === 'verified' ? 'bg-grantsman-500' :
//                     guard.status === 'missed-call' ? 'bg-yellow-500' :
//                     'bg-red-500'
//                   }`}></span>
//                 </div>
//                 <p className="text-xs text-gray-600 font-medium">{guard.site}</p>
//                 <p className="text-xs text-gray-500 mt-1">Device: {guard.device}</p>
//                 <p className="text-xs text-gray-500">Last ping: {guard.lastPing}</p>
//                 <p className="text-xs text-gray-400 mt-1 font-mono">
//                   {guard.lat != null && guard.lng != null
//                     ? `${guard.lat.toFixed(4)}, ${guard.lng.toFixed(4)}`
//                     : 'Location unavailable'}
//                 </p>
//               </div>
//             ))}
//             {!loading && guards.length === 0 && (
//               <p className="text-sm text-gray-500 text-center py-8">No guard location data yet.</p>
//             )}
//           </div>

//           {/* Legend */}
//           <div className="mt-6 pt-4 border-t border-gray-200">
//             <p className="text-sm font-medium text-grantsman-900 mb-3">Status Legend</p>
//             <div className="space-y-2 text-xs">
//               <div className="flex items-center">
//                 <div className="w-3 h-3 bg-grantsman-500 rounded-full mr-2"></div>
//                 <span>Verified & On-Post</span>
//               </div>
//               <div className="flex items-center">
//                 <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
//                 <span>Missed Call</span>
//               </div>
//               <div className="flex items-center">
//                 <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
//                 <span>SOS / Emergency</span>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default LiveMapPage;
