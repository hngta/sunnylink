const en: Record<string, string> = {
	address: 'Enter a private IP address or a .local hostname.',
	bad_code: 'The pairing code is incorrect.',
	pairing_disabled: 'Set the SunnyConf pairing code on your comma first.',
	rate_limited: 'Too many attempts. Try again in a moment.',
	sunnyconf_unreachable:
		'Could not reach SunnyConf. Check the address, Wi-Fi and browser local network permission.',
	device_error: 'The device returned an unexpected response.',
	write_unconfirmed: 'The device did not confirm this change. Refresh to check the current value.',
	offroad_required: 'Only available off-road.',
	unauthorized: 'Pairing expired. Pair this device again.'
};

export function t(text: string, values?: Record<string, string | number>) {
	const translated = en[text] ?? text;
	return values
		? translated.replace(/\{(\w+)\}/g, (placeholder, name) => String(values[name] ?? placeholder))
		: translated;
}
