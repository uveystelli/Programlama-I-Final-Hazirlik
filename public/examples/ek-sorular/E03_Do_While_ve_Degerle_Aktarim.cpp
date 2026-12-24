#include <iostream>
using namespace std;

void Azalt(int x)
{
    do
    {
        x--;
        cout << x << " ";
    } while (x > 3);
}

int main()
{
    int a = 5;
    Azalt(a);
    cout << a;
    return 0;
}
