import React, {useState} from 'react';
import {Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import PopIn from './PopIn.js';

// dropdown with the same API as the Picker that react native used to include
export default function Picker({selectedValue, onValueChange, style, children}) {
	const [open, setOpen] = useState(false)
	const options = React.Children.toArray(children).map(child => child.props)
	const selected = options.find(option => option.value === selectedValue) || options[0]
	const {width} = StyleSheet.flatten(style)

	const choose = (option, index) => {
		setOpen(false)
		if (option.value !== selectedValue) onValueChange(option.value, index)
	}

	return (
		<>
			<TouchableOpacity
				accessibilityRole="combobox"
				accessibilityState={{expanded: open}}
				activeOpacity={0.5}
				style={[styles.field, {width}]}
				onPress={() => setOpen(true)}>
				<Text style={styles.value} numberOfLines={1}>{selected.label}</Text>
				<View style={styles.arrow} />
			</TouchableOpacity>
			<Modal
				animationType="fade"
				transparent={true}
				visible={open}
				onRequestClose={() => setOpen(false)}>
				<View style={styles.centered}>
					<TouchableOpacity
						accessibilityLabel="Close"
						activeOpacity={1}
						style={styles.backdrop}
						onPress={() => setOpen(false)} />
					<PopIn style={styles.menu}>
						<ScrollView>
							{options.map((option, index) => (
								<TouchableOpacity
									key={String(option.value)}
									accessibilityRole="menuitem"
									accessibilityState={{selected: option === selected}}
									activeOpacity={0.5}
									style={[styles.option, option === selected && styles.optionSelected]}
									onPress={() => choose(option, index)}>
									<Text style={styles.optionText}>{option.label}</Text>
								</TouchableOpacity>
							))}
						</ScrollView>
					</PopIn>
				</View>
			</Modal>
		</>
	)
}

Picker.Item = () => null

const styles = StyleSheet.create({
	field: {
		minHeight: 32,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'flex-end',
	},

	value: {
		flexShrink: 1,
		fontSize: 18,
		color: '#ffffff',
	},

	arrow: {
		marginLeft: 8,
		marginRight: 4,
		borderLeftWidth: 5,
		borderRightWidth: 5,
		borderTopWidth: 6,
		borderLeftColor: 'transparent',
		borderRightColor: 'transparent',
		borderTopColor: '#ffffff',
	},

	centered: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},

	backdrop: {
		...StyleSheet.absoluteFill,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
	},

	menu: {
		width: 240,
		maxHeight: '70%',
		borderWidth: 2,
		borderColor: '#a21414',
		borderRadius: 8,
		backgroundColor: '#2f2a24',
		overflow: 'hidden',
	},

	option: {
		paddingVertical: 12,
		paddingHorizontal: 20,
	},

	optionSelected: {
		backgroundColor: '#a21414',
	},

	optionText: {
		fontSize: 18,
		color: '#ffffff',
	},
})
