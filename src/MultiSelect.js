import React, {useState} from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import PopIn from './PopIn.js';

// collapsible checklist. items need a Name and an id, selectedItems is a list of ids
export default function MultiSelect({items, selectedItems, onSelectedItemsChange, selectText}) {
	const [open, setOpen] = useState(false)

	const toggle = (id) => {
		if (selectedItems.includes(id)) onSelectedItemsChange(selectedItems.filter(x => x !== id))
		else onSelectedItemsChange([...selectedItems, id])
	}

	return (
		<View>
			<TouchableOpacity
				accessibilityRole="button"
				accessibilityState={{expanded: open}}
				activeOpacity={0.5}
				style={styles.header}
				onPress={() => setOpen(!open)}>
				<Text style={styles.headerText}>
					{selectText}{selectedItems.length > 0 ? ` (${selectedItems.length})` : ""}
				</Text>
				<View style={[styles.arrow, open && styles.arrowOpen]} />
			</TouchableOpacity>
			{open &&
				<PopIn>
					{items.map(item => {
						const checked = selectedItems.includes(item.id)
						return (
							<TouchableOpacity
								key={item.id}
								accessibilityRole="checkbox"
								accessibilityState={{checked}}
								activeOpacity={0.5}
								style={styles.item}
								onPress={() => toggle(item.id)}>
								<Image
									source={checked ? require('./full_checkbox.png') : require('./empty_checkbox.png')}
									style={styles.checkbox} />
								<Text style={styles.itemText}>{item.Name}</Text>
							</TouchableOpacity>
						)
					})}
				</PopIn>
			}
		</View>
	)
}

const styles = StyleSheet.create({
	header: {
		paddingVertical: 10,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},

	headerText: {
		fontSize: 20,
		color: '#ffffff',
	},

	arrow: {
		marginRight: 4,
		borderLeftWidth: 5,
		borderRightWidth: 5,
		borderTopWidth: 6,
		borderLeftColor: 'transparent',
		borderRightColor: 'transparent',
		borderTopColor: '#ffffff',
	},

	arrowOpen: {
		transform: [{rotate: '180deg'}],
	},

	item: {
		paddingVertical: 6,
		flexDirection: 'row',
		alignItems: 'center',
	},

	checkbox: {
		width: 24,
		height: 24,
		marginRight: 10,
		resizeMode: 'contain',
	},

	itemText: {
		flexShrink: 1,
		fontSize: 16,
		color: '#ffffff',
	},
})
