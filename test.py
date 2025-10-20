dataArray = [["지민", 180], ["정국", 177], ["뷔", 183], ["슈가", 175], ["진", 179]]

def makeSimpleLinkedList(nameHeight):
	global memory, head, current, pre

	node = Node()
	node.data = nameHeight
	