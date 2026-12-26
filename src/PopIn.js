import React, {useEffect, useRef} from 'react';
import {Animated} from 'react-native';

// springs its children into view when they mount
export default function PopIn({style, children}) {
	const progress = useRef(new Animated.Value(0)).current

	useEffect(() => {
		Animated.spring(progress, {
			toValue: 1,
			friction: 7,
			tension: 90,
			useNativeDriver: true,
		}).start()
	}, [progress])

	const animatedStyle = {
		opacity: progress.interpolate({inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp'}),
		transform: [{scale: progress.interpolate({inputRange: [0, 1], outputRange: [0.85, 1]})}],
	}

	return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
}
