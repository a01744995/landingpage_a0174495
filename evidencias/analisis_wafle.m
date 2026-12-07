% WAFLE | Análisis de la corrida estática 8 y escenario vertical de referencia.
% 45.1 g: configuración indicada por MAX_apogeo_real.ork.
% 3 g: propelente indicado por MAX_apogeo_real.rpl.json.
% El escenario se calculó después de GAMMA y omite arrastre y apertura.
% Los 66.1 m de RPL y los 68 m medidos son los valores de GAMMA.

carpeta = fileparts(mfilename('fullpath'));
datos = readmatrix(fullfile(carpeta, 'corrida_8.csv'), 'NumHeaderLines', 1);
tiempo = datos(:,1);
fuerza = datos(:,2);
assert(all(isfinite(tiempo) & isfinite(fuerza)) && all(diff(tiempo) > 0), ...
    'Se necesitan muestras finitas con tiempos crecientes.');

base = mean(fuerza(tiempo < 4));
empuje = fuerza - base;
[pico, indicePico] = max(empuje);
indices = find(empuje >= 0.05 * pico);
intervalo = indices(1):indices(end);
impulso = trapz(tiempo(intervalo), empuje(intervalo));
fprintf('Corrida 8: %.2f N máximo a %.2f s; %.3f N s de impulso.\n', ...
    pico, tiempo(indicePico), impulso);

fig = figure('Color','white');
plot(tiempo, empuje, 'LineWidth', 1.4);
grid on
xlabel('Tiempo desde el inicio del registro (s)')
ylabel('Fuerza corregida (N)')
title('Ensayo estático WAFLE · Corrida 8')
exportgraphics(fig, fullfile(carpeta, 'prueba-estatica.png'), 'Resolution', 160)

g = 9.80665;
masaInicial = 0.0451;
masaPropelente = 0.003;
tMotor = tiempo(intervalo) - tiempo(intervalo(1));
fMotor = empuje(intervalo);
duracion = tMotor(end);
masa = @(t) masaInicial - masaPropelente * t / duracion;
aceleracion = @(t) interp1(tMotor, fMotor, t, 'linear') / masa(t) - g;
opciones = odeset('RelTol',1e-8,'AbsTol',1e-9,'MaxStep',0.005);
[t1,s1] = ode45(@(t,s) [s(2);aceleracion(t)], [0 duracion], [0;0], opciones);
vFinal = s1(end,2);
assert(vFinal > 0, 'El escenario no sigue ascendiendo al apagado.');
t2 = linspace(0,vFinal/g,201)';
h2 = s1(end,1) + vFinal*t2 - 0.5*g*t2.^2;
apogeoIdeal = h2(end);
fprintf('Escenario vertical ideal posterior al vuelo: %.2f m.\n', apogeoIdeal);
fprintf('GAMMA: RPL 66.1 m, altímetro 68 m, error RPL %.2f %%.\n', abs(66.1-68)/68*100);

fig = figure('Color','white');
plot([t1;t2(2:end)+duracion], [s1(:,1);h2(2:end)], 'LineWidth', 1.4);
grid on
xlabel('Tiempo desde el inicio del intervalo de empuje (s)')
ylabel('Altura sobre la base (m)')
title('Escenario vertical de referencia')
subtitle('Cálculo posterior con el ensayo estático, sin arrastre ni apertura')
exportgraphics(fig, fullfile(carpeta, 'ascenso-ideal.png'), 'Resolution', 160)

